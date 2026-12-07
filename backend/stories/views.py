from django.http import JsonResponse, HttpResponse
from django.shortcuts import get_object_or_404
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import generics, permissions, status
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.views import APIView
from .services.story_generator import generate_first_chapter, StoryGenerationError, generate_next_chapter
from .services.agents import AgentError, review_chapter
from .services.memory import rebuild_memory, retrieve_context
from .services.planning import plan_story, validate_outline, PlanningError
from rest_framework.exceptions import APIException


from .models import Story, Chapter, StoryboardScene
from .serializers import StorySerializer, ChapterSerializer

from base64 import b64decode
from pathlib import Path
from uuid import uuid4

from django.conf import settings

from .services.cloudflare_images import (
    CloudflareImageError,
    generate_image,
)

User = get_user_model()

class GenerationUnavailable(APIException):
    status_code = 503


def user_payload(user):
    return {"id": user.id, "username": user.username, "email": user.email}


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        username = request.data.get("username", "").strip()
        email = request.data.get("email", "").strip().lower()
        password = request.data.get("password", "")

        if not username or not email or not password:
            return Response({"detail": "Username, email, and password are required."}, status=400)
        if User.objects.filter(username__iexact=username).exists():
            return Response({"detail": "That username is already in use."}, status=400)
        if User.objects.filter(email__iexact=email).exists():
            return Response({"detail": "That email is already registered."}, status=400)
        try:
            validate_password(password)
        except Exception as exc:
            return Response({"detail": " ".join(exc.messages)}, status=400)

        user = User.objects.create_user(username=username, email=email, password=password)
        token = Token.objects.create(user=user)
        return Response({"token": token.key, "user": user_payload(user)}, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        identifier = request.data.get("username", "").strip()
        password = request.data.get("password", "")
        user = authenticate(username=identifier, password=password)
        if user is None:
            try:
                user_by_email = User.objects.get(email__iexact=identifier)
                user = authenticate(username=user_by_email.username, password=password)
            except User.DoesNotExist:
                user = None
        if user is None:
            return Response({"detail": "Invalid username/email or password."}, status=401)
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"token": token.key, "user": user_payload(user)})


class LogoutView(APIView):
    def post(self, request):
        request.auth.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CurrentUserView(APIView):
    def get(self, request):
        return Response(user_payload(request.user))


class StoryMemoryView(APIView):
    def get_story(self, request, pk):
        return get_object_or_404(Story, pk=pk, user=request.user)

    def get(self, request, pk):
        story = self.get_story(request, pk)
        memories = retrieve_context(story, request.query_params.get("q", ""), 30)
        return Response([{
            "id": item.id, "kind": item.kind, "key": item.key, "value": item.value,
            "source_chapter": item.source_chapter, "confidence": item.confidence,
        } for item in memories])

    def post(self, request, pk):
        story = self.get_story(request, pk)
        rebuild_memory(story)
        return self.get(request, pk)


class StoryReviewView(APIView):
    def post(self, request, pk, chapter_id):
        story = get_object_or_404(Story, pk=pk, user=request.user)
        chapter = get_object_or_404(story.chapters, pk=chapter_id)
        try:
            review = review_chapter(chapter)
        except AgentError as exc:
            return Response({"detail": str(exc)}, status=503)
        return Response({
            "id": review.id, "agent": review.agent, "chapter": chapter.id,
            "overall_score": review.overall_score, "strengths": review.strengths,
            "issues": review.issues, "suggestions": review.suggestions,
            "summary": review.summary, "created_at": review.created_at,
        }, status=201)


def health_check(request):
    return JsonResponse({
        "status": "ok",
        "message": "CSC603 Django backend is running"
    })


class StoryListCreateView(generics.ListCreateAPIView):
    serializer_class = StorySerializer

    def get_queryset(self):
        return Story.objects.filter(user=self.request.user).prefetch_related("chapters").order_by("-updated_at")

    def perform_create(self, serializer):
        # Story creation is lightweight; generation starts when the user requests a plan.
        serializer.save(user=self.request.user)


class StoryOutlineView(APIView):
    def get_story(self, request, pk):
        return get_object_or_404(Story, pk=pk, user=request.user)

    def get(self, request, pk):
        story = self.get_story(request, pk)
        return Response({"story_id": story.pk, "outline": story.outline, "status": story.status})

    def post(self, request, pk):
        story = self.get_story(request, pk)
        if story.chapters.exists():
            return Response({"detail": "Cannot regenerate a plan after chapter generation."}, status=400)
        try:
            outline = plan_story(story)
        except PlanningError as exc:
            return Response({"detail": str(exc)}, status=503)
        story.outline = outline
        story.status = "draft"
        story.save(update_fields=["outline", "status", "updated_at"])
        return Response({"story_id": story.pk, "outline": outline, "status": story.status})


class ApproveOutlineView(APIView):
    def post(self, request, pk):
        story = get_object_or_404(Story, pk=pk, user=request.user)
        if story.chapters.exists():
            return Response({"detail": "This story already has generated chapters."}, status=400)
        try:
            outline = validate_outline(request.data.get("outline", story.outline), story.number_of_chapters)
        except PlanningError as exc:
            return Response({"detail": str(exc)}, status=400)
        story.outline = outline
        story.status = "approved"
        story.save(update_fields=["outline", "status", "updated_at"])
        try:
            generate_first_chapter(story)
        except StoryGenerationError as exc:
            return Response({"detail": f"Outline saved, but Chapter 1 generation failed: {exc}"}, status=503)
        story.refresh_from_db()
        return Response(StorySerializer(story).data)


class StoryDetailView(generics.RetrieveDestroyAPIView):
    serializer_class = StorySerializer

    def get_queryset(self):
        return Story.objects.filter(user=self.request.user).prefetch_related("chapters")


class NextChapterView(APIView):
    def post(self, request, pk):
        story = get_object_or_404(Story, pk=pk, user = request.user)

        choice = request.data.get("choice", "").strip()
        if not choice:
            return Response({"detail": "choice is required"}, status=400)

        if story.chapters.count() >= story.number_of_chapters:
            return Response({"detail": "This story has reached its chapter limit."}, status=400)

        if not story.chapters.exists():
            return Response({"detail": "no Chapter found"}, status=400)
        try:
            chapter = generate_next_chapter(story, choice)
        except StoryGenerationError as e:
            raise GenerationUnavailable(str(e))
        return Response(ChapterSerializer(chapter).data, status=201)

class StoryboardImageView(APIView):
    def post(self, request):
        prompt = str(request.data.get("prompt", "")).strip()

        if not prompt:
            return Response(
                {"detail": "prompt is required"},
                status=400,
            )

        try:
            image_data = generate_image(
                prompt,
                request.data.get("steps", 4),
            )

            _, encoded_image = image_data.split(",", 1)

            image_directory = (
                Path(settings.MEDIA_ROOT) / "storyboard"
            )
            image_directory.mkdir(
                parents=True,
                exist_ok=True,
            )

            filename = f"{uuid4().hex}.jpg"
            image_path = image_directory / filename

            image_path.write_bytes(
                b64decode(encoded_image)
            )

            image_url = request.build_absolute_uri(
                f"{settings.MEDIA_URL}storyboard/{filename}"
            )

            return Response(
                {
                    "image_url": image_url,
                    "model": "flux-1-schnell",
                },
                status=201,
            )

        except CloudflareImageError as error:
            return Response(
                {"detail": str(error)},
                status=503,
            )

class StoryboardScenesView(APIView):
    def put(self, request, pk):
        story = get_object_or_404(Story, pk=pk, user=request.user)
        try:
            chapter_number = int(request.data.get("chapter_number"))
        except (TypeError, ValueError):
            return Response({"detail": "Valid chapter_number is required."}, status=400)
        get_object_or_404(Chapter, story=story, number=chapter_number)
        scenes = request.data.get("scenes", [])
        if not isinstance(scenes, list) or len(scenes) > 30:
            return Response({"detail": "Expected up to 30 scenes."}, status=400)

        from urllib.parse import urlparse, unquote
        from django.db import transaction
        media_prefix = settings.MEDIA_URL.rstrip("/") + "/storyboard/"
        expected_host = urlparse(request.build_absolute_uri("/")).netloc
        with transaction.atomic():
            for index, scene in enumerate(scenes, 1):
                if not isinstance(scene, dict):
                    return Response({"detail": "Invalid scene."}, status=400)
                try:
                    number = int(scene.get("scene_number", index))
                except (TypeError, ValueError):
                    return Response({"detail": "Invalid scene number."}, status=400)
                if not 1 <= number <= 30:
                    return Response({"detail": "Scene number must be between 1 and 30."}, status=400)
                defaults = {
                    "title": str(scene.get("title") or "")[:200],
                    "caption": str(scene.get("caption") or ""),
                    "prompt": str(scene.get("prompt") or ""),
                    "style": str(scene.get("style") or "Cinematic")[:50],
                    "ratio": str(scene.get("ratio") or "16:9")[:5],
                }
                image_url = str(scene.get("image_url") or "")
                if image_url:
                    parsed = urlparse(image_url)
                    # Only accept a path served from our own media endpoint.
                    if parsed.netloc and parsed.netloc != expected_host:
                        return Response({"detail": "Image must be hosted by this application."}, status=400)
                    if not parsed.path.startswith(media_prefix):
                        return Response({"detail": "Invalid storyboard image URL."}, status=400)
                    filename = unquote(parsed.path[len(media_prefix):])
                    if not filename or "/" in filename or "\\" in filename or filename in (".", ".."):
                        return Response({"detail": "Invalid image filename."}, status=400)
                    relative_path = "storyboard/" + filename
                    if not (Path(settings.MEDIA_ROOT) / relative_path).is_file():
                        return Response({"detail": "Storyboard image file not found."}, status=400)
                    defaults["image"] = relative_path
                # Missing image_url preserves any previously saved image.
                StoryboardScene.objects.update_or_create(
                    story=story, chapter_number=chapter_number, scene_number=number,
                    defaults=defaults,
                )
        return Response({"saved": len(scenes)})

    def get(self, request, pk):
        story = get_object_or_404(Story, pk=pk, user=request.user)
        return Response([{
            "chapter_number": scene.chapter_number, "scene_number": scene.scene_number,
            "title": scene.title, "caption": scene.caption, "prompt": scene.prompt,
            "style": scene.style, "ratio": scene.ratio,
            "image_url": request.build_absolute_uri(scene.image.url) if scene.image else "",
        } for scene in StoryboardScene.objects.filter(story=story)])


class StorybookExportView(APIView):
    def get(self, request, pk):
        story = get_object_or_404(Story, pk=pk, user=request.user)
        if not story.chapters.exists():
            return Response({"detail": "Generate at least one chapter before exporting."}, status=400)
        from .services.storybook_export import create_storybook_pdf
        pdf = create_storybook_pdf(story)
        response = HttpResponse(pdf, content_type="application/pdf")
        response["Content-Disposition"] = f'inline; filename="storyforge-{story.pk}.pdf"'
        return response

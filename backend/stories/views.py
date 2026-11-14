from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import generics, permissions, status
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.views import APIView
from .services.story_generator import generate_first_chapter, StoryGenerationError, generate_next_chapter
from rest_framework.exceptions import APIException

from .models import Story
from .serializers import StorySerializer, ChapterSerializer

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


def health_check(request):
    return JsonResponse({
        "status": "ok",
        "message": "CSC603 Django backend is running"
    })


class StoryListCreateView(generics.ListCreateAPIView):
    serializer_class = StorySerializer

    def get_queryset(self):
        if self.request.user.is_authenticated:
            return Story.objects.filter(user=self.request.user)
        return Story.objects.none()

    def perform_create(self, serializer):
        if self.request.user.is_authenticated:
            story = serializer.save(user=self.request.user)
        else:
            story = serializer.save()
        try:
            generate_first_chapter(story)
        except StoryGenerationError as e:
            story.delete()
            raise GenerationUnavailable(str(e))

class NextChapterView(APIView):
    def post(self, request, pk):
        story = get_object_or_404(Story, pk=pk, user = request.user)

        choice = request.data.get("choice", "").strip()
        if not choice:
            return Response({"detail": "choice is required"}, status=400)

        if not story.chapters.exists():
            return Response({"detail": "no Chapter found"}, status=400)
        try:
            chapter = generate_next_chapter(story, choice)
        except StoryGenerationError as e:
            raise GenerationUnavailable(str(e))
        return Response(ChapterSerializer(chapter).data, status=201)
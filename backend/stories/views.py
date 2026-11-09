from django.http import JsonResponse
from rest_framework import generics

from .models import Story
from .serializers import StorySerializer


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
            serializer.save(user=self.request.user)
        else:
            serializer.save()
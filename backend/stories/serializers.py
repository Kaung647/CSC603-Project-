from rest_framework import serializers
from .models import Story
from .models import Chapter


class ChapterSerializer(serializers.ModelSerializer):
    class Meta:
        model = Chapter
        fields = ["id", "number", "title", "text", "choices", "summary", "chosen_choice", "created_at"]

class StorySerializer(serializers.ModelSerializer):
    chapters = ChapterSerializer(many = True, read_only = True)

    class Meta:
        model = Story
        fields = "__all__"
        read_only_fields = ["id", "user", "outline", "status", "created_at", "updated_at"]

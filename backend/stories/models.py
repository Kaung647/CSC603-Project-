from django.db import models
from django.conf import settings


class Story(models.Model):
    GENRE_CHOICES = [
        ("Fantasy", "Fantasy"),
        ("Horror", "Horror"),
        ("Romance", "Romance"),
        ("Mystery", "Mystery"),
        ("Sci-Fi", "Science Fiction"),
        ("Adventure", "Adventure"),
    ]

    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("approved", "Approved"),
        ("completed", "Completed"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True
    )

    title = models.CharField(max_length=200)
    description = models.TextField()
    genre = models.CharField(max_length=50, choices=GENRE_CHOICES)
    writing_style = models.CharField(max_length=50, default="Cinematic")
    target_audience = models.CharField(max_length=50, blank=True)

    main_character = models.CharField(max_length=100)
    character_description = models.TextField(blank=True)
    setting = models.CharField(max_length=200, blank=True)

    number_of_chapters = models.PositiveIntegerField(default=5)
    chapter_length = models.CharField(max_length=50, default="Medium")
    ending_type = models.CharField(max_length=50, default="Happy")

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="draft"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title

class Chapter(models.Model):
    story = models.ForeignKey(
        Story,
        on_delete=models.CASCADE,
        related_name="chapters"
    )

    number = models.PositiveIntegerField()
    title = models.CharField(max_length=200)
    text = models.TextField()
    summary = models.TextField()
    choices = models.JSONField(default=list)
    chosen_choice = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Story title: {self.story}, Chapter: {self.number}, Chapter Title: {self.title} "

    class Meta:
        ordering = ["number"]
        unique_together = ["story", "number"]


from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("stories", "0002_chapter")]

    operations = [
        migrations.CreateModel(
            name="StoryMemory",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("kind", models.CharField(choices=[("fact", "Fact"), ("character", "Character"), ("setting", "Setting"), ("event", "Event"), ("thread", "Open thread")], default="fact", max_length=30)),
                ("key", models.CharField(max_length=120)),
                ("value", models.TextField()),
                ("source_chapter", models.PositiveIntegerField(blank=True, null=True)),
                ("confidence", models.FloatField(default=1.0)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("story", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="memories", to="stories.story")),
            ],
            options={"ordering": ["-confidence", "-updated_at"], "unique_together": {("story", "key")}},
        ),
        migrations.CreateModel(
            name="AgentReview",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("agent", models.CharField(default="review", max_length=40)),
                ("overall_score", models.PositiveIntegerField(default=0)),
                ("strengths", models.JSONField(default=list)),
                ("issues", models.JSONField(default=list)),
                ("suggestions", models.JSONField(default=list)),
                ("summary", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("chapter", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name="reviews", to="stories.chapter")),
                ("story", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="reviews", to="stories.story")),
            ],
            options={"ordering": ["-created_at"]},
        ),
    ]

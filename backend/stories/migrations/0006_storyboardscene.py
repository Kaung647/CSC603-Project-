from django.db import migrations, models
import django.db.models.deletion


def ensure_storyboard_table(apps, schema_editor):
    model = apps.get_model("stories", "StoryboardScene")
    table = model._meta.db_table
    connection = schema_editor.connection
    if table not in connection.introspection.table_names():
        schema_editor.create_model(model)
        return
    with connection.cursor() as cursor:
        columns = {col.name for col in connection.introspection.get_table_description(cursor, table)}
    required = {"id", "story_id", "chapter_number", "scene_number", "title", "caption",
                "prompt", "style", "ratio", "image", "updated_at"}
    missing = required - columns
    if missing:
        raise RuntimeError(f"Existing {table} is incompatible; missing columns: {sorted(missing)}")


class Migration(migrations.Migration):
    dependencies = [("stories", "0005_alter_story_genre")]
    operations = [
        # Register the model in Django's migration state without creating a table.
        migrations.SeparateDatabaseAndState(
            database_operations=[],
            state_operations=[
                migrations.CreateModel(
                    name="StoryboardScene",
                    fields=[
                        ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                        ("chapter_number", models.PositiveIntegerField()),
                        ("scene_number", models.PositiveIntegerField()),
                        ("title", models.CharField(max_length=200)),
                        ("caption", models.TextField()),
                        ("prompt", models.TextField()),
                        ("style", models.CharField(max_length=50)),
                        ("ratio", models.CharField(max_length=5)),
                        ("image", models.ImageField(blank=True, upload_to="storyboard/")),
                        ("updated_at", models.DateTimeField(auto_now=True)),
                        ("story", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="storyboard_scenes", to="stories.story")),
                    ],
                    options={"ordering": ["chapter_number", "scene_number"]},
                ),
            ],
        ),
        # The model is now in historical state, so apps.get_model works.
        migrations.RunPython(ensure_storyboard_table, migrations.RunPython.noop),
    ]

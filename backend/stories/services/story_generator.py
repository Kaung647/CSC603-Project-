import json
from .llm import generate
from ..models import Chapter, Story

def generate_first_chapter(story:Story):
    prompt = f"""Write chapter 1 of a {story.genre} story titled {story.title}
                Chapter length: {story.chapter_length}
                Story idea:{story.description}
                writing style:{story.writing_style}
                main character:{story.main_character}
                character description:{story.character_description}
                setting:{story.setting}
                target audience: {story.target_audience}

            Reply only with a JSON object with these keys: title, text, summary in 2 to 3 sentences, and choices, a list of exactly 3 short options for what happens next.
            No markdown and no text outside the JSON.
    """
    raw = generate(prompt)
    data = json.loads(raw)

    chapter = Chapter.objects.create(
        story=story,
        number=1,
        title=data["title"],
        text=data["text"],
        choices=data["choices"],
        summary=data["summary"]
    )
    return chapter
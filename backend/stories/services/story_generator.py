import json
from .llm import generate
from ..models import Chapter, Story
from google.genai import errors
from .memory import rebuild_memory
from .agents import AgentError, write_next_chapter, extract_facts

class StoryGenerationError(Exception):
    pass



def generate_first_chapter(story:Story):
    plan = story.outline[0] if story.outline else None
    prompt = f"""Write chapter 1 of a {story.genre} story titled {story.title}
                Approved chapter plan: {json.dumps(plan) if plan else 'No approved plan'}
                Full story arc: {json.dumps(story.outline) if story.outline else 'Not available'}
                Follow the approved chapter 1 title and summary; preserve the planned arc while allowing later branching.
                Chapter length: {story.chapter_length}
                Story idea:{story.description}
                writing style:{story.writing_style}
                main character:{story.main_character}
                character description:{story.character_description}
                setting:{story.setting}
                target audience: {story.target_audience}

            Reply only with a JSON object with these keys: title, text, summary in 2 to 3 sentences, and choices, a list of exactly 3 short options for what happens next.
            No markdown and no text outside the JSON.
            Give chapter its own title, different from {story.title}
            write the choices in 3rd person, about {story.main_character}
    """
    try:
        raw = generate(prompt,json_mode=True)
        data = json.loads(raw)
    except (errors.APIError, RuntimeError, ValueError) as e:
        raise StoryGenerationError(f"Gemini generation failed: {e}")
    except json.JSONDecodeError:
        raise StoryGenerationError("Gemini returned invalid JSON.")


    for key in ["title", "text", "summary", "choices"]:
        if key not in data:
            raise StoryGenerationError(f"Gemini response is missing '{key}'.")
    if not isinstance(data["choices"], list) or len(data["choices"]) != 3:
        raise StoryGenerationError("Gemini must return exactly 3 choices.")

    chapter = Chapter.objects.create(
        story=story,
        number=1,
        title=data["title"],
        text=data["text"],
        choices=data["choices"],
        summary=data["summary"]
    )
    rebuild_memory(story)
    try:
        extract_facts(chapter)
    except AgentError:
        pass
    return chapter

def generate_next_chapter(story, choice):
    try:
        return write_next_chapter(story, choice)
    except AgentError as exc:
        raise StoryGenerationError(str(exc)) from exc

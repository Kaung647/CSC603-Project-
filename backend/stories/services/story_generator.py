import json
from .llm import generate
from ..models import Chapter, Story
from google.genai import errors

class StoryGenerationError(Exception):
    pass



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
            Give chapter its own title, different from {story.title}
            write the choices in 3rd person, about {story.main_character}
    """
    try:
        raw = generate(prompt,json_mode=True)
        data = json.loads(raw)
    except errors.APIError as e:
        raise StoryGenerationError("Gemini is unavailable right now, please try again")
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
    return chapter

def generate_next_chapter(story, choice):
    chapters = story.chapters.all()
    last_chapter = chapters.last()
    summaries = "\n".join(f"Chapter {c.number}: {c.summary}" for c in chapters)
    next_number = last_chapter.number + 1
    prompt = f"""   Write chapter {next_number}  of a {story.genre} story titled {story.title}
                    Chapter length: {story.chapter_length}
                    Story idea:{story.description}
                    writing style:{story.writing_style}
                    main character:{story.main_character}
                    character description:{story.character_description}
                    setting:{story.setting}
                    target audience: {story.target_audience}
                    
                    
                    The story so far is {summaries}
                    last chapter = {last_chapter.text}
                    reader's Choice = {choice}

                    write chapter {next_number}, continuing directly from the last chapter and following the readers choices
                    Reply only with a JSON object with these keys: title, text, summary in 2 to 3 sentences, and choices, a list of exactly 3 short options for what happens next.
                    No markdown and no text outside the JSON.
                    Give chapter its own title, different from {story.title}
                    write the choices in 3rd person, about {story.main_character}
    """
    try:
        raw = generate(prompt, json_mode = True)
        data = json.loads(raw)
    except errors.APIError as e:
        raise StoryGenerationError("Gemini is unavailable right now")
    except json.JSONDecodeError:
        raise StoryGenerationError("Gemini returned invalid JSON")

    for key in ["title", "text", "summary", "choices"]:
        if key not in data:
            raise StoryGenerationError(f"Gemini response is missing '{key}'.")
    if not isinstance(data["choices"], list) or len(data["choices"]) != 3:
        raise StoryGenerationError("Gemini must return exactly 3 choices.")

    last_chapter.chosen_choice = choice
    last_chapter.save()

    chapter = Chapter.objects.create(
        story=story,
        number=next_number,
        title=data["title"],
        text=data["text"],
        choices=data["choices"],
        summary=data["summary"]
    )

    return chapter
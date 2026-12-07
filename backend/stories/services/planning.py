"""AI Planning Agent: create and validate a full story plan."""
import json
from google.genai import errors
from .llm import generate

class PlanningError(Exception):
    pass

def validate_outline(value, count):
    if not isinstance(value, list) or len(value) != count:
        raise PlanningError(f"The outline must contain exactly {count} chapters.")
    result = []
    for index, chapter in enumerate(value, 1):
        if not isinstance(chapter, dict):
            raise PlanningError("Each chapter must be an object.")
        title = chapter.get("title")
        summary = chapter.get("summary")
        if not isinstance(title, str) or not title.strip() or len(title) > 200:
            raise PlanningError(f"Chapter {index} needs a title (max 200 characters).")
        if not isinstance(summary, str) or not summary.strip() or len(summary) > 1500:
            raise PlanningError(f"Chapter {index} needs a summary (max 1500 characters).")
        result.append({"number": index, "title": title.strip(), "summary": summary.strip()})
    return result

def plan_story(story):
    prompt = f"""You are the Planning Agent for a branching story application.
Create a coherent {story.number_of_chapters}-chapter story outline. Plan character development,
consistent motivations, a rising conflict, and an ending matching the requested ending type.
Title: {story.title}
Premise: {story.description}
Genre: {story.genre}
Style: {story.writing_style}
Audience: {story.target_audience}
Main character: {story.main_character}
Character facts: {story.character_description}
Setting: {story.setting}
Ending: {story.ending_type}
The plan is a guiding arc: reader choices can change how future chapters unfold.
Return ONLY a JSON object with an 'chapters' array of exactly {story.number_of_chapters}
objects, each with 'number', 'title', and 'summary' (2-3 sentences). No markdown."""
    try:
        data = json.loads(generate(prompt, json_mode=True))
        chapters = data if isinstance(data, list) else data.get("chapters")
        return validate_outline(chapters, story.number_of_chapters)
    except (errors.APIError, RuntimeError, ValueError, TypeError, json.JSONDecodeError) as exc:
        raise PlanningError(f"Planning Agent could not generate a valid outline: {exc}") from exc

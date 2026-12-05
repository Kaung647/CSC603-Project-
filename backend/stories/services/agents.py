import json

from google.genai import errors

from .llm import generate
from .memory import context_text, remember
from ..models import AgentReview, Chapter


class AgentError(Exception):
    pass


def _json(prompt):
    try:
        return json.loads(generate(prompt, json_mode=True))
    except (json.JSONDecodeError, errors.APIError, RuntimeError, ValueError) as exc:
        raise AgentError("The AI agent is temporarily unavailable or returned invalid JSON.") from exc


def _validate_chapter(data):
    required = ["title", "text", "summary", "choices"]
    for key in required:
        if key not in data:
            raise AgentError(f"Writing agent response is missing '{key}'.")
    if not isinstance(data["choices"], list) or len(data["choices"]) != 3:
        raise AgentError("Writing agent must return exactly 3 choices.")


def write_next_chapter(story, choice):
    last = story.chapters.last()
    number = (last.number + 1) if last else 1
    memory = context_text(story, f"{choice} {last.text if last else ''}")
    prompt = f"""You are the Writing Agent for an interactive {story.genre} story.
Write chapter {number} of '{story.title}' and continue directly from the reader's choice.
Story premise: {story.description}
Main character: {story.main_character} — {story.character_description}
Setting: {story.setting}
Style: {story.writing_style}; audience: {story.target_audience}; length: {story.chapter_length}
Approved story outline: {json.dumps(story.outline)}
Current chapter plan: {json.dumps(story.outline[number - 1]) if number <= len(story.outline) else 'No plan'}
Follow the plan when compatible with the reader choice; prioritize the reader choice and established facts.
Reader choice: {choice}
Relevant RAG memory:
{memory}
Previous chapter:
{last.text if last else 'No previous chapter.'}

Return only JSON with: title, text, summary (2-3 sentences), choices (exactly 3 short third-person options).
Avoid contradicting the relevant memory and do not mention the writing process."""
    data = _json(prompt)
    _validate_chapter(data)
    if last:
        last.chosen_choice = choice
        last.save(update_fields=["chosen_choice"])
    chapter = Chapter.objects.create(
        story=story, number=number, title=data["title"], text=data["text"],
        summary=data["summary"], choices=data["choices"],
    )
    remember(story, f"chapter {number} summary", chapter.summary, "event", number, 0.9)
    remember(story, f"chapter {number} choice", choice, "event", number, 0.95)
    try:
        extract_facts(chapter)
    except AgentError:
        pass
    return chapter


def review_chapter(chapter):
    story = chapter.story
    memory = context_text(story, chapter.text, 6)
    prompt = f"""You are the Review Agent for a collaborative story studio.
Review chapter {chapter.number} of '{story.title}'. Check continuity against the RAG memory,
character consistency, pacing, prose quality, and whether the ending choices are useful.
Chapter text:
{chapter.text}
RAG memory:
{memory}

Return only JSON with these keys:
overall_score (integer 0-100), strengths (array of 2-4 strings), issues (array of strings),
suggestions (array of strings), summary (one concise paragraph)."""
    data = _json(prompt)
    review = AgentReview.objects.create(
        story=story, chapter=chapter, agent="review",
        overall_score=max(0, min(100, int(data.get("overall_score", 0)))),
        strengths=data.get("strengths", []), issues=data.get("issues", []),
        suggestions=data.get("suggestions", []), summary=data.get("summary", ""),
    )
    return review

def extract_facts(chapter):
    story = chapter.story
    prompt = f"""
        You are the Fact Extractor for the story '{story.title}'.
        Read chapter {chapter.number} below and list the lasting facts it establishes.

        Only include facts that should stay true later in the story, such as:
        - character traits (examples: age, appearance, personality)
        - abilities and limits(examples: can't swim, knows magic)
        - fears
        - relationships between characters
        - details about places

        Do NOT include plot events (what happened in this chapter).

        Chapter text:
        {chapter.text}

        Return only JSON in this format:
        {{"facts": [{{"subject": "...", "attribute": "...", "value": "...", "kind": "..."}}]}}
        kind must be one of: character, setting, fact.
    """
    data = _json(prompt)
    facts = data.get("facts", [])

    for fact in facts:
        if not all(k in fact for k in ("subject", "attribute", "value", "kind")):
            continue
        key = f"{fact['subject']}: {fact['attribute']}"
        remember(story, key, fact["value"], fact["kind"], chapter.number)

    return facts
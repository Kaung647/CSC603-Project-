import re
from django.db.models import Q
from ..models import StoryMemory

STOP_WORDS = {
    "the", "and", "that", "with", "from", "this", "they", "their", "into", "about",
    "chapter", "story", "what", "when", "where", "which", "will", "would", "could",
}


def _terms(text):
    return {word for word in re.findall(r"[a-zA-Z0-9']+", text.lower()) if len(word) > 3 and word not in STOP_WORDS}


def remember(story, key, value, kind="fact", source_chapter=None, confidence=1.0):
    if not value:
        return
    StoryMemory.objects.update_or_create(
        story=story,
        key=key,
        defaults={
            "kind": kind,
            "value": value.strip(),
            "source_chapter": source_chapter,
            "confidence": confidence,
        },
    )


def rebuild_memory(story):
    story.memories.filter(Q(source_chapter__isnull=True) | Q(kind=...)).delete()
    remember(story, "story premise", story.description)
    remember(story, "main character", f"{story.main_character}: {story.character_description}", "character")
    remember(story, "setting", story.setting, "setting")
    remember(story, "genre and style", f"{story.genre}; {story.writing_style}; audience: {story.target_audience}")
    for chapter in story.chapters.all():
        remember(story, f"chapter {chapter.number} summary", chapter.summary, "event", chapter.number, 0.9)
        if chapter.chosen_choice:
            remember(story, f"chapter {chapter.number} choice", chapter.chosen_choice, "event", chapter.number, 0.95)
    return story.memories.all()


def retrieve_context(story, query="", limit=8):
    memories = list(story.memories.all())
    if not memories:
        memories = list(rebuild_memory(story))
    query_terms = _terms(query)
    ranked = sorted(
        memories,
        key=lambda memory: (len(query_terms & _terms(f"{memory.key} {memory.value}")), memory.confidence),
        reverse=True,
    )
    return ranked[:limit]


def context_text(story, query="", limit=8):
    return "\n".join(f"- [{memory.kind}] {memory.key}: {memory.value}" for memory in retrieve_context(story, query, limit))

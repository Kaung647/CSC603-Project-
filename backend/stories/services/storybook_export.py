"""Create a polished illustrated PDF from a saved Story and storyboard scenes."""
from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape

from django.conf import settings
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.platypus import (
    BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer, Image,
    PageBreak, KeepTogether, NextPageTemplate,
)
from reportlab.lib.pagesizes import letter

INK = colors.HexColor('#242034')
PURPLE = colors.HexColor('#44316f')
MUTED = colors.HexColor('#777184')
RULE = colors.HexColor('#ddd6e8')
PAGE_W, PAGE_H = letter


def _safe_image_path(scene):
    """Return a local image path only when it is inside MEDIA_ROOT."""
    if not scene.image:
        return None
    try:
        path = Path(scene.image.path).resolve()
        root = Path(settings.MEDIA_ROOT).resolve()
        if path.is_file() and root in path.parents:
            return path
    except (OSError, ValueError, NotImplementedError):
        pass
    return None


def _picture(path, max_width=420, max_height=215):
    width, height = ImageReader(str(path)).getSize()
    if not width or not height:
        return None
    factor = min(max_width / width, max_height / height, 1)
    image = Image(str(path), width=width * factor, height=height * factor)
    image.hAlign = 'CENTER'
    return image


def _draw_cover(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(PURPLE)
    canvas.rect(0, PAGE_H - 14, PAGE_W, 14, fill=1, stroke=0)
    canvas.setStrokeColor(RULE)
    canvas.line(90, 90, PAGE_W - 90, 90)
    canvas.restoreState()


def _draw_page(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(RULE)
    canvas.line(65, 47, PAGE_W - 65, 47)
    canvas.setFillColor(MUTED)
    canvas.setFont('Helvetica', 8)
    canvas.drawString(65, 33, 'STORYFORGE AI  /  ILLUSTRATED EDITION')
    canvas.drawRightString(PAGE_W - 65, 33, str(doc.page - 1))
    canvas.restoreState()


def create_storybook_pdf(story):
    """Return complete PDF bytes; preserve chapter text and use saved images only."""
    buffer = BytesIO()
    doc = BaseDocTemplate(
        buffer, pagesize=letter, title=story.title or 'Illustrated Story',
        author='StoryForge AI', leftMargin=65, rightMargin=65,
        topMargin=66, bottomMargin=64,
    )
    cover_frame = Frame(65, 70, PAGE_W - 130, PAGE_H - 140,
                        leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    body_frame = Frame(65, 64, PAGE_W - 130, PAGE_H - 130,
                       leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    doc.addPageTemplates([
        PageTemplate(id='Cover', frames=[cover_frame], onPage=_draw_cover),
        PageTemplate(id='Body', frames=[body_frame], onPage=_draw_page),
    ])

    title_style = ParagraphStyle(
        'NovelTitle', fontName='Times-Bold', fontSize=34, leading=41,
        alignment=TA_CENTER, textColor=PURPLE, spaceAfter=16,
    )
    subtitle_style = ParagraphStyle(
        'NovelSubtitle', fontName='Helvetica', fontSize=10, leading=16,
        alignment=TA_CENTER, textColor=MUTED, spaceAfter=20,
    )
    chapter_style = ParagraphStyle(
        'NovelChapter', fontName='Times-Bold', fontSize=21, leading=28,
        textColor=PURPLE, spaceAfter=22, keepWithNext=True,
    )
    body_style = ParagraphStyle(
        'NovelBody', fontName='Times-Roman', fontSize=11.5, leading=18,
        alignment=TA_JUSTIFY, textColor=INK, spaceAfter=13,
        allowWidows=0, allowOrphans=0,
    )
    caption_style = ParagraphStyle(
        'NovelCaption', fontName='Helvetica-Oblique', fontSize=8.5,
        leading=12, alignment=TA_CENTER, textColor=MUTED,
        spaceBefore=5, spaceAfter=9,
    )

    chapters = list(story.chapters.all().order_by('number'))
    scenes_by_chapter = {}
    for scene in story.storyboard_scenes.all().order_by('chapter_number', 'scene_number'):
        scenes_by_chapter.setdefault(scene.chapter_number, []).append(scene)

    cover_image = next((p for scene in story.storyboard_scenes.all().order_by(
        'chapter_number', 'scene_number') if (p := _safe_image_path(scene))), None)

    flow = [Spacer(1, 85), Paragraph(escape(story.title or 'Untitled Story'), title_style),
            Paragraph(escape(story.genre or 'An Illustrated Novel'), subtitle_style)]
    if cover_image:
        try:
            picture = _picture(cover_image, max_width=370, max_height=340)
            if picture:
                flow.extend([Spacer(1, 14), picture])
        except Exception:
            pass
    flow.extend([Spacer(1, 35), Paragraph('AN ILLUSTRATED STORY', subtitle_style),
                 Paragraph('Created with StoryForge AI', subtitle_style),
                 NextPageTemplate('Body'), PageBreak()])

    for chapter_index, chapter in enumerate(chapters):
        if chapter_index:
            flow.append(PageBreak())
        flow.append(Paragraph(
            f'Chapter {chapter.number}: {escape(chapter.title or "Untitled")}', chapter_style))
        raw_text = chapter.text or ''
        paragraphs = [p.strip() for p in raw_text.split('\n\n') if p.strip()]
        if not paragraphs and raw_text.strip():
            paragraphs = [raw_text.strip()]
        valid_scenes = []
        for scene in scenes_by_chapter.get(chapter.number, []):
            path = _safe_image_path(scene)
            if path:
                valid_scenes.append((scene, path))
        positions = {}
        if paragraphs:
            for i, entry in enumerate(valid_scenes):
                index = min(len(paragraphs) - 1, ((i + 1) * len(paragraphs) - 1) // (len(valid_scenes) + 1))
                positions.setdefault(index, []).append(entry)
        for index, paragraph in enumerate(paragraphs):
            flow.append(Paragraph(escape(paragraph).replace('\n', '<br/>'), body_style))
            for scene, path in positions.get(index, []):
                try:
                    picture = _picture(path, max_width=420, max_height=215)
                    if picture:
                        # Short label avoids repeating the entire story as an image caption.
                        caption = (scene.title or f'Illustration {scene.scene_number}').strip()[:100]
                        flow.append(KeepTogether([
                            Spacer(1, 5), picture,
                            Paragraph(escape(caption), caption_style),
                        ]))
                except Exception:
                    # A broken illustration should not prevent downloading the story.
                    continue

    doc.build(flow)
    return buffer.getvalue()

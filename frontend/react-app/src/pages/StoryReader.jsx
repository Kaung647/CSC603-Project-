import { useEffect, useState } from 'react'
import './StoryReader.css'
import { nextChapter, reviewChapter, getStoryMemory, fetchIllustratedBookPdf } from '../utils/api'

const FALLBACK_CHOICES = [
  {
    id: 'A',
    title: 'Enter the abandoned castle',
    detail: 'Explore the ancient halls and uncover their secrets.',
  },
  {
    id: 'B',
    title: 'Follow the mysterious stranger',
    detail: 'Discover who has been watching from the shadows.',
  },
  {
    id: 'C',
    title: 'Return to the village',
    detail: 'Seek advice before taking the next step.',
  },
]

function choicesForChapter(chapter) {
  if (!Array.isArray(chapter?.choices) || chapter.choices.length === 0) {
    return FALLBACK_CHOICES
  }

  return chapter.choices.slice(0, 3).map((choice, index) => ({
    id: String.fromCharCode(65 + index),
    title: typeof choice === 'string' ? choice : choice.title,
    detail:
      typeof choice === 'object' && choice.detail
        ? choice.detail
        : `Continue the story from ${chapter.title}.`,
  }))
}

function makeChapter(story, outline, number, choice) {
  const planned = outline[number - 1] || {
    title: `Chapter ${number}`,
    summary: 'The adventure continues.',
  }

  const hero = story.protagonist?.trim() || 'The traveler'
  const setting = story.setting?.trim() || 'a distant land'

  const branch = choice
    ? `After deciding to ${choice.title.toLowerCase()}, ${hero} followed that path, knowing the decision could change everything.`
    : `${hero} stood at the edge of ${setting}, uncertain what the next day would bring.`

  return {
    number,
    title: planned.title,
    text: `${planned.summary}

${branch}

A quiet wind carried a warning across the landscape. Every new discovery raised more questions, and the journey had only just begun.`,
    choice: choice?.id || null,
  }
}

export default function StoryReader({
  story,
  outline,
  storyId,
  onBack,
  onStoryboard,
  onChaptersChange,
  initialChapters = [],
}) {
  const storageKey = `ai-story-reader-${JSON.stringify({
    story,
    outline,
  })}`

  const [chapters, setChapters] = useState(() => {
    if (initialChapters.length) {
      return initialChapters
    }

    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null')

      if (Array.isArray(saved) && saved.length) {
        return saved
      }
    } catch {
      // Use generated fallback chapter
    }

    return [makeChapter(story, outline, 1)]
  })

  const [selected, setSelected] = useState('A')
  const [current, setCurrent] = useState(chapters.length - 1)
  const [notice, setNotice] = useState('')
  const [working, setWorking] = useState(false)
  const [memory, setMemory] = useState([])

  const chapter = chapters[current]
  const chapterChoices = choicesForChapter(chapter)
  const isLatest = current === chapters.length - 1
  const finished = chapters.length >= outline.length

  useEffect(() => {
    onChaptersChange?.(chapters)
  }, [chapters, onChaptersChange])

  useEffect(() => {
    setSelected(chapterChoices[0]?.id || 'A')
  }, [chapter.number, chapterChoices.length])

  useEffect(() => {
    if (!storyId) return
    getStoryMemory(storyId)
      .then(data => setMemory(data))
      .catch(() => {})
  }, [storyId, chapters.length])

  async function continueStory() {
    if (!isLatest) {
      setCurrent(current + 1)
      return
    }

    if (finished) {
      setNotice('You have reached the end of this outline.')
      return
    }

    const choice =
      chapterChoices.find((item) => item.id === selected) ||
      chapterChoices[0]

    setWorking(true)

    try {
      const generatedChapter = storyId
        ? await nextChapter(storyId, choice.title)
        : makeChapter(story, outline, chapters.length + 1, choice)

      const updatedChapters = [...chapters, generatedChapter]

      setChapters(updatedChapters)
      setCurrent(updatedChapters.length - 1)

      localStorage.setItem(storageKey, JSON.stringify(updatedChapters))

      setNotice(
        `${storyId ? 'Writing Agent' : 'Sample'} chapter ${
          updatedChapters.length
        } created for path ${choice.id}.`
      )

      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      setNotice(
        error.message || 'The Writing Agent could not generate a chapter.'
      )
    } finally {
      setWorking(false)
    }
  }

  async function reviewCurrentChapter() {
    if (!storyId || !chapter.id) return

    setWorking(true)

    try {
      const review = await reviewChapter(storyId, chapter.id)

      setNotice(
        `Review Agent score: ${review.overall_score}/100 — ${review.summary}`
      )
    } catch (error) {
      setNotice(error.message || 'The Review Agent could not review this chapter.')
    } finally {
      setWorking(false)
    }
  }

  async function openIllustratedBook(download = false) {
    if (!storyId) {
      setNotice('Save this story to Django before exporting a PDF.')
      return
    }
    // Open the preview tab immediately so Safari does not block it.
    const previewTab = download ? null : window.open('', '_blank')
    if (previewTab) previewTab.document.title = 'Preparing illustrated book...'
    setWorking(true)
    setNotice('Preparing your illustrated storybook PDF...')
    try {
      const blob = await fetchIllustratedBookPdf(storyId)
      const url = URL.createObjectURL(blob)
      if (download) {
        const link = document.createElement('a')
        link.href = url
        link.download = `storyforge-${storyId}.pdf`
        document.body.appendChild(link)
        link.click()
        link.remove()
      } else if (previewTab) {
        previewTab.location.href = url
      } else {
        window.open(url, '_blank')
      }
      setNotice(download ? 'PDF download started.' : 'Illustrated book preview opened.')
      // Keep blob URLs alive long enough for the browser to load/download.
      setTimeout(() => URL.revokeObjectURL(url), 120000)
    } catch (error) {
      if (previewTab) previewTab.close()
      setNotice(error.message || 'Could not export the illustrated book.')
    } finally {
      setWorking(false)
    }
  }

  function saveProgress() {
    localStorage.setItem(storageKey, JSON.stringify(chapters))
    setNotice('Story saved in this browser.')
  }

  return (
    <main className="reader-page">
      <div className="reader-wrap">
        <button className="back-link" onClick={onBack} type="button">
          ← Back to Outline
        </button>

        <div className="reader-heading">
          <span className="section-kicker">STEP 03 · STORY READER</span>
          <h1>{story.title || 'Untitled Story'}</h1>
          <p>
            {story.genre} · Chapter {chapter.number} of {outline.length}
          </p>
        </div>

        <div className="reader-layout">
          <section className="reader-main">
            <div className="reader-banner">
              <span>✦ WRITING AGENT</span>
              <span>
                Chapter {chapter.number} / {outline.length}
              </span>
            </div>

            <h2>
              Chapter {chapter.number}: {chapter.title}
            </h2>

            <p className="reader-disclaimer">
              {storyId
                ? 'Writing Agent and RAG memory are active for this story.'
                : 'Demo text only — connect this story to Django to activate the agents.'}
            </p>

            <div className="reader-text">
              {chapter.text.split('\n\n').map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            <div className="reader-actions">
              <button
                className="draft-button"
                type="button"
                onClick={saveProgress}
              >
                Save Progress
              </button>

              {storyId && chapter.id && (
                <button
                  className="draft-button"
                  type="button"
                  disabled={working}
                  onClick={reviewCurrentChapter}
                >
                  Review Chapter
                </button>
              )}

              <button
                className="draft-button"
                type="button"
                onClick={() => onStoryboard?.(chapter)}
              >
                ▣ Generate Storyboard
              </button>
              {storyId && (
                <>
                  <button className="draft-button" type="button" disabled={working}
                    onClick={() => openIllustratedBook(false)}>
                    Preview Illustrated Book
                  </button>
                  <button className="draft-button" type="button" disabled={working}
                    onClick={() => openIllustratedBook(true)}>
                    Download PDF
                  </button>
                </>
              )}
            </div>

            {notice && (
              <p className="reader-notice" role="status">
                {notice}
              </p>
            )}
          </section>

          <aside className="reader-side">
            <h3>Story Chapters</h3>

            <div className="reader-chapters">
              {chapters.map((item, index) => (
                <button
                  key={index}
                  type="button"
                  className={index === current ? 'selected' : ''}
                  onClick={() => setCurrent(index)}
                >
                  Chapter {item.number}: {item.title}
                </button>
              ))}
            </div>
            <div className="reader-memory">
              <h3>Story Memory</h3>
              {memory
                .filter(item=> item.kind !== 'event' )
                .map(item =>(
                  <p key ={item.id}>
                    <strong>{item.key}</strong>: {item.value}
                  </p>
                
                ))}
            </div>

            <div className="reader-choices">
              <span className="section-kicker">
                YOUR STORY, YOUR CHOICE
              </span>

              <h3>{finished ? 'The End' : 'What happens next?'}</h3>

              {isLatest && !finished && (
                <>
                  <p>Choose a path to shape the next chapter.</p>

                  {chapterChoices.map((choice) => (
                    <label
                      className={
                        selected === choice.id
                          ? 'reader-choice active'
                          : 'reader-choice'
                      }
                      key={choice.id}
                    >
                      <input
                        type="radio"
                        name="branch"
                        checked={selected === choice.id}
                        onChange={() => setSelected(choice.id)}
                      />

                      <span>
                        <strong>
                          {choice.id}. {choice.title}
                        </strong>
                        <small>{choice.detail}</small>
                      </span>
                    </label>
                  ))}
                </>
              )}

              <button
                className="primary-button reader-continue"
                type="button"
                disabled={working || (finished && isLatest)}
                onClick={continueStory}
              >
                {working
                  ? 'Agent is working…'
                  : finished && isLatest
                    ? 'Story Complete'
                    : isLatest
                      ? 'Generate Next Chapter →'
                      : 'Read Next Chapter →'}
              </button>
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}
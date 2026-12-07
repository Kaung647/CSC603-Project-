import { useEffect, useMemo, useState } from 'react'
import './Storyboard.css'
import { generateStoryboardImage, saveStoryboardScenes, getStoryboardScenes } from '../utils/api'

const STYLES = [
  'Cinematic',
  'Anime',
  'Watercolor',
  'Comic Book',
  'Fantasy Art',
]

const RATIOS = ['16:9', '1:1', '9:16']

function scenesFromChapter(chapter, story, count, style, ratio) {
  const sentences =
    chapter.text.match(/[^.!?]+[.!?]+/g)?.map(text => text.trim()) || [
      chapter.text.trim(),
    ]

  const focusTypes = [
    'Establish the opening setting and atmosphere.',
    'Show the main character beginning the action.',
    'Show the main conflict or important discovery.',
    'Show the turning point or strongest visual moment.',
    'Show the consequences of the events.',
    'Show the chapter ending and the next-story hook.',
  ]

  return Array.from({ length: count }, (_, index) => {
    const start = Math.floor(
      (index * sentences.length) / count
    )

    const end = Math.floor(
      ((index + 1) * sentences.length) / count
    )

    const excerpt =
      sentences.slice(start, Math.max(start + 1, end)).join(' ') ||
      chapter.summary ||
      chapter.title

    const focus =
      focusTypes[index] ||
      `Show a distinct moment from scene ${index + 1}.`

    const prompt = `${style} storyboard illustration for a ${story.genre || 'fantasy'} story.

Story title: ${story.title || 'Untitled Story'}
Chapter: ${chapter.title}
Main character: ${story.protagonist || 'the hero'}
Setting: ${story.setting || 'a fictional world'}

Scene ${index + 1} of ${count}.
Scene focus: ${focus}

Specific story moment:
${excerpt}

Create a visually distinct image for this scene.
Do not repeat the composition of the other scenes.
Keep the main character appearance, clothing, setting, and art style consistent.
Aspect ratio: ${ratio}.`

    return {
      id: `${chapter.number}-${index + 1}`,
      title: `Scene ${index + 1}: ${
        index === 0
          ? 'Opening'
          : index === count - 1
            ? 'Turning Point'
            : 'The Journey'
      }`,
      caption: excerpt,
      prompt,
      version: 1,
      image: null,
    }
  })
}

export default function Storyboard({
  story,
  storyId,
  chapters,
  initialChapter = 1,
  onBack,
  initialBoards = {},
  onBoardsChange,
}) {
  const [chapterNumber, setChapterNumber] =
    useState(initialChapter)

  const [sceneCount, setSceneCount] = useState(4)
  const [style, setStyle] = useState('Cinematic')
  const [ratio, setRatio] = useState('16:9')
  const [includeCaptions, setIncludeCaptions] =
    useState(true)

  const [boards, setBoards] = useState(() => {
    if (Object.keys(initialBoards).length) {
      return initialBoards
    }

    try {
      return JSON.parse(localStorage.getItem(`ai-storyboard-${story.title}-${story.protagonist}`) || '{}') || {}
    } catch {
      return {}
    }
  })

  const [message, setMessage] = useState('')
  const [generating, setGenerating] = useState(false)

  const storageKey = useMemo(
    () =>
      `ai-storyboard-${story.title}-${story.protagonist}`,
    [story.title, story.protagonist]
  )

  const chapter =
    chapters.find(
      item => item.number === Number(chapterNumber)
    ) || chapters[0]

  const scenes = boards[chapter.number] || []
  // Retrieve previously saved scenes when opening a story. Keep browser-only
  // images when the database has no image reference yet.
  useEffect(() => {
    if (!storyId) return
    let active = true
    getStoryboardScenes(storyId).then(saved => {
      if (!active || !Array.isArray(saved)) return
      setBoards(previous => {
        const next = { ...previous }
        for (const row of saved) {
          const number = Number(row.chapter_number)
          const id = `${number}-${row.scene_number}`
          const existing = (next[number] || []).find(item => item.id === id)
          const item = {
            ...existing, ...row, id,
            image: row.image_url || existing?.image || null,
            version: existing?.version || 1,
          }
          next[number] = [...(next[number] || []).filter(item => item.id !== id), item]
            .sort((a, b) => Number(a.id.split('-').pop()) - Number(b.id.split('-').pop()))
        }
        return next
      })
    }).catch(error => { if (active) setMessage(`Could not load saved scenes: ${error.message}`) })
    return () => { active = false }
  }, [storyId])


  useEffect(() => {
    onBoardsChange?.(boards)
  }, [boards, onBoardsChange])

  async function generateScenes(event) {
    event?.preventDefault()

    if (!storyId) {
      setMessage(
        'This story is not connected to Django.'
      )
      return
    }

    setGenerating(true)
    setMessage(
      'FLUX Schnell is generating your images...'
    )

    try {
      const plannedScenes = scenesFromChapter(
        chapter,
        story,
        Number(sceneCount),
        style,
        ratio
      )

      const generatedScenes = await Promise.all(
        plannedScenes.map(async scene => {
          const response = await generateStoryboardImage(scene.prompt)

          return {
            ...scene,
            image: response.image_url || response.image,
          }
        })
      )

      setBoards(previous => ({
        ...previous,
        [chapter.number]: generatedScenes,
      }))

      setMessage(
        'AI storyboard images generated successfully.'
      )
    } catch (error) {
      setMessage(
        error.message || 'Image generation failed.'
      )
    } finally {
      setGenerating(false)
    }
  }

  async function regenerateScene(id) {
    const scene = scenes.find(item => item.id === id)

    if (!scene) return

    setGenerating(true)
    setMessage('Regenerating scene...')

    try {
      const response =
        await generateStoryboardImage(scene.prompt)

      setBoards(previous => ({
        ...previous,
        [chapter.number]: previous[chapter.number].map(
          item =>
            item.id === id
              ? {
                  ...item,
                  image:
                    response.image_url ||
                    response.image,
                  version: item.version + 1,
                }
              : item
        ),
      }))

      setMessage('Scene regenerated successfully.')
    } catch (error) {
      setMessage(
        error.message || 'Scene regeneration failed.'
      )
    } finally {
      setGenerating(false)
    }
  }

  function editScene(id, field, value) {
    setBoards(previous => ({
      ...previous,
      [chapter.number]: (
        previous[chapter.number] || []
      ).map(scene =>
        scene.id === id
          ? {
              ...scene,
              [field]: value,
            }
          : scene
      ),
    }))
  }

  async function saveStoryboard() {
    localStorage.setItem(storageKey, JSON.stringify(boards))
    if (!storyId) {
      setMessage('Saved in this browser only. Open a saved Django story to export images.')
      return
    }
    setMessage('Saving storyboard images to Django...')
    try {
      // Save every chapter, not just the chapter currently selected.
      for (const [number, chapterScenes] of Object.entries(boards)) {
        if (!chapterScenes.length) continue
        await saveStoryboardScenes(storyId, Number(number), chapterScenes.map((scene, index) => ({
          scene_number: Number(scene.id?.split('-').pop()) || index + 1,
          title: scene.title || '',
          caption: scene.caption || '',
          prompt: scene.prompt || '',
          style: scene.style || style,
          ratio: scene.ratio || ratio,
          image_url: scene.image || scene.image_url || '',
        })))
      }
      setMessage('Storyboard images saved to Django. They are ready for PDF export.')
    } catch (error) {
      setMessage(`Saved locally, but Django save failed: ${error.message}`)
    }
  }

  return (
    <main className="board-page">
      <div className="board-wrap">
        <button
          type="button"
          className="back-link"
          onClick={onBack}
        >
          ← Back to Story Reader
        </button>

        <div className="board-heading">
          <span className="section-kicker">
            STEP 04 · STORYBOARD STUDIO
          </span>

          <h1>Bring Your Story to Life</h1>

          <p>
            Create illustrated scenes for{' '}
            <strong>{story.title}</strong>.
          </p>
        </div>

        <div className="board-layout">
          <section
            className="board-controls"
            aria-label="Storyboard settings"
          >
            <h2>Scene Settings</h2>

            <label>
              Chapter
              <select
                value={chapterNumber}
                onChange={event =>
                  setChapterNumber(
                    Number(event.target.value)
                  )
                }
              >
                {chapters.map(item => (
                  <option
                    key={item.number}
                    value={item.number}
                  >
                    Chapter {item.number}: {item.title}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Number of Scenes
              <select
                value={sceneCount}
                onChange={event =>
                  setSceneCount(
                    Number(event.target.value)
                  )
                }
              >
                {[2, 3, 4, 5, 6].map(number => (
                  <option key={number} value={number}>
                    {number} scenes
                  </option>
                ))}
              </select>
            </label>

            <label>
              Art Style
              <select
                value={style}
                onChange={event =>
                  setStyle(event.target.value)
                }
              >
                {STYLES.map(item => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>

            <label>
              Image Ratio
              <select
                value={ratio}
                onChange={event =>
                  setRatio(event.target.value)
                }
              >
                {RATIOS.map(item => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>

            <label className="board-checkbox">
              <input
                type="checkbox"
                checked={includeCaptions}
                onChange={event =>
                  setIncludeCaptions(
                    event.target.checked
                  )
                }
              />
              Include captions
            </label>

            <button
              type="button"
              className="primary-button board-generate"
              disabled={generating}
              onClick={generateScenes}
            >
              {generating
                ? 'Generating images...'
                : '✦ Generate AI Scenes'}
            </button>

            <p className="board-help">
              Images are generated using Cloudflare
              Workers AI and FLUX Schnell.
            </p>
          </section>

          <section
            className="board-results"
            aria-label="Storyboard panels"
          >
            <div className="board-results-heading">
              <div>
                <span className="section-kicker">
                  ILLUSTRATED SEQUENCE
                </span>

                <h2>
                  Chapter {chapter.number} Storyboard
                </h2>
              </div>

              <span className="board-counter">
                {scenes.length} scenes
              </span>
            </div>

            {scenes.length === 0 ? (
              <div className="board-empty">
                <span>▣</span>
                <h3>Your storyboard starts here</h3>
                <p>
                  Generate AI scenes to create images.
                </p>
              </div>
            ) : (
              <div className="board-grid">
                {scenes.map((scene, index) => (
                  <article
                    className="board-card"
                    key={scene.id}
                  >
                    <div
                      className={`board-placeholder ${
                        ratio === '1:1'
                          ? 'square'
                          : ratio === '9:16'
                            ? 'portrait'
                            : ''
                      }`}
                    >
                      <span className="board-frame-number">
                        {String(index + 1).padStart(2, '0')}
                      </span>

                      {scene.image ? (
                        <img
                          src={scene.image}
                          alt={scene.title}
                        />
                      ) : (
                        <>
                          <div className="board-placeholder-symbol">
                            ✧
                          </div>

                          <span>
                            AI IMAGE PLACEHOLDER
                          </span>
                        </>
                      )}

                      <small>
                        {style} · {ratio}
                      </small>
                    </div>

                    <div className="board-card-body">
                      <label>
                        Scene Title
                        <input
                          value={scene.title}
                          onChange={event =>
                            editScene(
                              scene.id,
                              'title',
                              event.target.value
                            )
                          }
                        />
                      </label>

                      {includeCaptions && (
                        <label>
                          Caption
                          <textarea
                            rows={3}
                            value={scene.caption}
                            onChange={event =>
                              editScene(
                                scene.id,
                                'caption',
                                event.target.value
                              )
                            }
                          />
                        </label>
                      )}

                      <details>
                        <summary>
                          View / Edit Image Prompt
                        </summary>

                        <textarea
                          rows={5}
                          value={scene.prompt}
                          onChange={event =>
                            editScene(
                              scene.id,
                              'prompt',
                              event.target.value
                            )
                          }
                        />
                      </details>

                      <button
                        type="button"
                        className="board-outline-btn"
                        disabled={generating}
                        onClick={() =>
                          regenerateScene(scene.id)
                        }
                      >
                        ↻ Regenerate Image
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {scenes.length > 0 && (
              <div className="board-footer-actions">
                <button
                  type="button"
                  className="primary-button"
                  onClick={saveStoryboard}
                >
                  Save Storyboard
                </button>
              </div>
            )}

            {message && (
              <p className="board-message" role="status">
                {message}
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
import { useState } from 'react'
import { createStory } from '../utils/api'
import './CreateStory.css'

const initial = {
  title: '',
  description: '',
  genre: 'Fantasy',
  style: 'Cinematic',
  audience: 'Young Adult',
  protagonist: '',
  characterDetails: '',
  setting: '',
  chapters: '5',
  length: 'Medium',
  ending: 'Open-ended'
}

export default function CreateStory({ onBack, onGenerateOutline }) {
  const [form, setForm] = useState(() => {
    try {
      return {
        ...initial,
        ...JSON.parse(
          localStorage.getItem('ai-story-draft') || '{}'
        )
      }
    } catch {
      return initial
    }
  })

  const [errors, setErrors] = useState({})
  const [preview, setPreview] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState('')

  // Update form values
  const set = (field, value) => {
    setForm(old => ({
      ...old,
      [field]: value
    }))

    setSaved(false)
    setApiError('')

    setErrors(old => ({
      ...old,
      [field]: ''
    }))
  }

  // Save draft locally
  const save = () => {
    localStorage.setItem(
      'ai-story-draft',
      JSON.stringify(form)
    )

    setSaved(true)
  }

  // Submit story to Django
  const submit = async (event) => {
    event.preventDefault()

    if (loading) return

    const next = {}

    if (!form.description.trim()) {
      next.description = 'Please describe your story idea.'
    }

    if (!form.protagonist.trim()) {
      next.protagonist = 'Please enter your main character.'
    }

    setErrors(next)

    if (Object.keys(next).length > 0) return

    setLoading(true)
    setApiError('')

    try {
      // Convert React form fields to Django model fields
      const payload = {
        title: form.title.trim() || 'Untitled Story',
        description: form.description.trim(),
        genre:
          form.genre === 'Science Fiction'
            ? 'Sci-Fi'
            : form.genre,
        writing_style: form.style,
        target_audience: form.audience,
        main_character: form.protagonist.trim(),
        character_description: form.characterDetails,
        setting: form.setting,
        number_of_chapters: Number(form.chapters),
        chapter_length: form.length,
        ending_type: form.ending
      }

      // Send authenticated request to Django
      const savedStory = await createStory(payload)

      console.log(
        'Story created successfully:',
        savedStory
      )

      // Save draft in browser
      save()

      // Store backend response for later use
      localStorage.setItem(
        'storyforge-current-story',
        JSON.stringify(savedStory)
      )

      // Continue to Story Outline page
      onGenerateOutline?.({
        ...form,
        id: savedStory.id,
        backendStory: savedStory
      })

    } catch (error) {
      console.error(
        'Error creating story:',
        error
      )

      setApiError(
        error.message ||
        'Unable to create story. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Text input component
  const field = (
    label,
    name,
    placeholder,
    required = false
  ) => (
    <label className="story-field">
      <span>
        {label} {required && <b>*</b>}
      </span>

      <input
        value={form[name]}
        onChange={e =>
          set(name, e.target.value)
        }
        placeholder={placeholder}
      />

      {errors[name] && (
        <small className="field-error">
          {errors[name]}
        </small>
      )}
    </label>
  )

  // Dropdown component
  const select = (label, name, options) => (
    <label className="story-field">
      <span>{label}</span>

      <select
        value={form[name]}
        onChange={e =>
          set(name, e.target.value)
        }
      >
        {options.map(option => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <main className="create-page">
      <div className="create-wrap">

        {/* Back button */}
        <button
          className="back-link"
          type="button"
          onClick={onBack}
        >
          ← Back to Home
        </button>

        {/* Heading */}
        <div className="create-heading">
          <div className="section-kicker">
            THE FIRST PAGE OF YOUR ADVENTURE
          </div>

          <h1>
            Create a New <em>Story.</em>
          </h1>

          <p>
            Give your imagination a starting point.
            We'll help you shape the rest.
          </p>
        </div>

        <div className="create-layout">

          {/* Story form */}
          <form
            className="story-form"
            onSubmit={submit}
            noValidate
          >

            {/* Section 1 */}
            <div className="form-section">
              <h2>
                <span>01</span> Your Story Idea
              </h2>

              {field(
                'Story title',
                'title',
                'e.g. The Lost Kingdom'
              )}

              <label className="story-field">
                <span>
                  Story description <b>*</b>
                </span>

                <textarea
                  rows="5"
                  value={form.description}
                  onChange={e =>
                    set(
                      'description',
                      e.target.value
                    )
                  }
                  placeholder="A young warrior discovers a mysterious map that leads to a forgotten kingdom..."
                />

                {errors.description && (
                  <small className="field-error">
                    {errors.description}
                  </small>
                )}
              </label>

              <div className="form-grid">

                {select(
                  'Genre',
                  'genre',
                  [
                    'Fantasy',
                    'Science Fiction',
                    'Mystery',
                    'Horror',
                    'Romance',
                    'Adventure',
                    'Drama'
                  ]
                )}

                {select(
                  'Writing style',
                  'style',
                  [
                    'Cinematic',
                    'Descriptive',
                    'Simple',
                    'Poetic',
                    'Humorous'
                  ]
                )}

                {select(
                  'Target audience',
                  'audience',
                  [
                    'Children',
                    'Teen',
                    'Young Adult',
                    'Adult'
                  ]
                )}

              </div>
            </div>

            {/* Section 2 */}
            <div className="form-section">
              <h2>
                <span>02</span> Characters & World
              </h2>

              <div className="form-grid two">

                {field(
                  'Main character',
                  'protagonist',
                  'e.g. Alex',
                  true
                )}

                {field(
                  'Setting',
                  'setting',
                  'e.g. Medieval kingdom'
                )}

              </div>

              <label className="story-field">
                <span>
                  Character description
                  <small> (optional)</small>
                </span>

                <textarea
                  rows="3"
                  value={form.characterDetails}
                  onChange={e =>
                    set(
                      'characterDetails',
                      e.target.value
                    )
                  }
                  placeholder="e.g. Alex is a brave 21-year-old warrior with black hair and a fear of deep water."
                />
              </label>
            </div>

            {/* Section 3 */}
            <div className="form-section">
              <h2>
                <span>03</span> Story Preferences
              </h2>

              <div className="form-grid">

                {select(
                  'Number of chapters',
                  'chapters',
                  ['3', '5', '8', '10']
                )}

                {select(
                  'Chapter length',
                  'length',
                  [
                    'Short',
                    'Medium',
                    'Long'
                  ]
                )}

                {select(
                  'Ending type',
                  'ending',
                  [
                    'Open-ended',
                    'Happy',
                    'Bittersweet',
                    'Tragic',
                    'Surprise me'
                  ]
                )}

              </div>
            </div>

            {/* Action buttons */}
            <div className="form-actions">

              <button
                className="draft-button"
                type="button"
                onClick={save}
                disabled={loading}
              >
                Save Draft
              </button>

              <button
                className="primary-button"
                type="submit"
                disabled={loading}
              >
                {loading
                  ? 'Generating Story...'
                  : 'Generate Outline →'}
              </button>

            </div>

            {/* Success message */}
            {saved && (
              <p
                className="save-message"
                role="status"
              >
                ✓ Draft saved in this browser.
              </p>
            )}

            {/* API error */}
            {apiError && (
              <p
                className="field-error"
                role="alert"
              >
                {apiError}
              </p>
            )}

          </form>

          {/* Right sidebar */}
          <aside className="story-aside">

            <div className="aside-badge">
              ✦ YOUR CREATIVE WORKSPACE
            </div>

            <h3>
              From idea to illustrated adventure.
            </h3>

            <p>
              Every great story starts with a spark.
              Describe yours, then shape it through
              AI-assisted planning.
            </p>

            <div className="aside-steps">

              <div>
                <b>01</b>
                <span>Describe your world</span>
              </div>

              <div>
                <b>02</b>
                <span>Review your outline</span>
              </div>

              <div>
                <b>03</b>
                <span>Read & choose paths</span>
              </div>

              <div>
                <b>04</b>
                <span>Generate storyboards</span>
              </div>

            </div>

            <div className="aside-note">
              ✧ Your story is saved to Django
              when you generate it.
            </div>

          </aside>

        </div>
      </div>

      {/* Preview modal */}
      {preview && (
        <div
          className="preview-overlay"
          role="presentation"
          onMouseDown={() =>
            setPreview(false)
          }
        >

          <section
            className="preview-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-title"
            onMouseDown={e =>
              e.stopPropagation()
            }
          >

            <button
              className="preview-close"
              aria-label="Close preview"
              onClick={() =>
                setPreview(false)
              }
            >
              ×
            </button>

            <span className="section-kicker">
              STORY PLAN · PREVIEW
            </span>

            <h2 id="preview-title">
              {form.title || 'Untitled Story'}
            </h2>

            <p>{form.description}</p>

            <dl>
              <dt>Genre</dt>
              <dd>{form.genre}</dd>

              <dt>Main character</dt>
              <dd>{form.protagonist}</dd>

              <dt>Chapters</dt>
              <dd>{form.chapters}</dd>

              <dt>Setting</dt>
              <dd>
                {form.setting || 'Not specified'}
              </dd>
            </dl>

            <p className="preview-notice">
              Story information is saved to Django.
              Generated chapter content will be
              displayed when connected to the
              Story Reader.
            </p>

            <button
              className="primary-button"
              type="button"
              onClick={() =>
                setPreview(false)
              }
            >
              Continue Editing
            </button>

          </section>
        </div>
      )}

    </main>
  )
}
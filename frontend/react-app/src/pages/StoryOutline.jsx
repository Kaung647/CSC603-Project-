import { useEffect, useState } from 'react'
import { generateOutline, approveStoryOutline } from '../utils/api'
import './StoryOutline.css'

function draftOutline(story) {
  const count = Number(story.chapters) || 5
  const name = story.protagonist || 'The protagonist'
  const setting = story.setting || 'an unfamiliar world'
  const beats = [
    ['The Beginning', `${name} discovers a mystery in ${setting}.`],
    ['The First Challenge', `${name} follows a clue and faces an unexpected obstacle.`],
    ['A New Discovery', `A surprising discovery changes ${name}'s understanding of the journey.`],
    ['The Turning Point', `${name} must make a difficult decision with lasting consequences.`],
    ['The Final Confrontation', `${name} faces the central conflict and makes a defining choice.`],
    ['A New Chapter', `${name} encounters a new ally, challenge, or revelation.`],
  ]
  const result = Array.from({ length: count }, (_, index) => {
    const [title, summary] = index === count - 1 ? ['The Resolution', `The main conflict reaches a conclusion consistent with the ${story.ending?.toLowerCase() || 'chosen'} ending.`] : beats[index % beats.length]
    return { number: index + 1, title, summary }
  })
  const first = story.backendStory?.chapters?.[0]
  if (first) result[0] = { number: 1, title: first.title, summary: first.summary }
  return result
}

export default function StoryOutline({ story, onBack, onApproved }) {
  const [chapters, setChapters] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('ai-story-outline') || 'null')
      return story.id ? (story.backendStory?.outline || []) : (cached?.storyKey === JSON.stringify(story) ? cached.chapters : draftOutline(story))
    } catch { return story.id ? [] : draftOutline(story) }
  })
  const [busy, setBusy] = useState(false)
  const [hasPlan, setHasPlan] = useState(Boolean(story.backendStory?.outline?.length))
  useEffect(() => {
    if (!story.id) return
    let cancelled = false
    if (story.backendStory?.outline?.length) {
      setChapters(story.backendStory.outline)
      setHasPlan(true)
      return
    }
    setBusy(true)
    generateOutline(story.id).then(data => {
      if (cancelled) return
      setChapters(data.outline)
      setHasPlan(true)
      setNotice('AI Planning Agent generated your outline. Review and approve it.')
    }).catch(error => {
      if (!cancelled) setNotice(error.message)
    }).finally(() => { if (!cancelled) setBusy(false) })
    return () => { cancelled = true }
  }, [story.id])
  const [editing, setEditing] = useState(null)
  const [notice, setNotice] = useState('')
  const update = (index, field, value) => setChapters(prev => prev.map((chapter, i) => i === index ? { ...chapter, [field]: value } : chapter))
  const saveOutline = (items = chapters) => {
    localStorage.setItem('ai-story-outline', JSON.stringify({ storyKey: JSON.stringify(story), chapters: items }))
    setNotice('Outline saved in this browser.')
  }
  const reset = async () => {
    if (!story.id || busy) return
    if (!window.confirm('Regenerate the AI outline and discard your edits?')) return
    setBusy(true)
    try {
      const result = await generateOutline(story.id)
      setChapters(result.outline)
      setHasPlan(true)
      setEditing(null)
      setNotice('A new AI outline was generated.')
    } catch (error) { setNotice(error.message) }
    finally { setBusy(false) }
  }
  const approve = async () => {
    if (!hasPlan || busy) return
    if (chapters.some(chapter => !chapter.title.trim() || !chapter.summary.trim())) {
      setNotice('Please add a title and summary for every chapter before approving.')
      return
    }
    setBusy(true)
    try {
      const result = await approveStoryOutline(story.id, chapters)
      saveOutline(chapters)
      localStorage.setItem('ai-story-approved-outline', JSON.stringify({ story, chapters, approvedAt: new Date().toISOString() }))
      onApproved?.(chapters, result)
    } catch (error) { setNotice(error.message) }
    finally { setBusy(false) }
  }
  return <main className="outline-page"><div className="outline-wrap">
    <button className="back-link" type="button" onClick={onBack}>← Back to Create Story</button>
    <div className="outline-heading"><span className="section-kicker">STEP 02 · STORY PLANNING</span><h1>Your Story <em>Outline.</em></h1><p>Review each chapter, edit the plot, and approve your plan before writing begins.</p></div>
    <div className="outline-layout"><section className="outline-panel">
      <div className="outline-panel-header"><div><span className="outline-tag">✦ PLANNING PREVIEW</span><h2>{story.title || 'Untitled Story'}</h2></div><span className="outline-count">{chapters.length} chapters</span></div>
      <p className="outline-disclaimer">The Planning Agent generates the full outline with Gemini. Edit and approve it before Chapter 1 is written.</p>
      <div className="outline-list">{chapters.map((chapter, index) => <article className="outline-chapter" key={chapter.number}>
        <div className="outline-step">{String(chapter.number).padStart(2, '0')}</div>
        <div className="outline-chapter-body">{editing === index ? <>
          <label>Chapter title<input value={chapter.title} onChange={e => update(index, 'title', e.target.value)} maxLength={100} /></label>
          <label>Chapter summary<textarea rows="3" value={chapter.summary} onChange={e => update(index, 'summary', e.target.value)} maxLength={600} /></label>
          <button type="button" className="outline-edit" onClick={() => { setEditing(null); saveOutline() }}>✓ Done Editing</button>
        </> : <><h3>Chapter {chapter.number}: {chapter.title}</h3><p>{chapter.summary}</p></>}</div>
        {editing !== index && <button type="button" className="outline-edit" onClick={() => setEditing(index)}>✎ Edit</button>}
      </article>)}</div>
      <div className="outline-actions"><button type="button" className="draft-button" onClick={reset} disabled={busy}>↻ Regenerate AI Outline</button><button type="button" className="draft-button" onClick={() => saveOutline()}>Save Outline</button><button type="button" className="primary-button" onClick={approve} disabled={busy || !hasPlan}>Approve Outline →</button></div>
      {busy && <p className="outline-notice" role="status">AI is working. Please wait...</p>}
      {notice && <p className="outline-notice" role="status">{notice}</p>}
    </section><aside className="outline-side"><span className="section-kicker">YOUR STORY</span><h3>{story.title || 'Untitled Story'}</h3><p>{story.description}</p><dl><dt>Genre</dt><dd>{story.genre}</dd><dt>Main character</dt><dd>{story.protagonist}</dd><dt>Setting</dt><dd>{story.setting || 'Not specified'}</dd><dt>Style</dt><dd>{story.style}</dd><dt>Ending</dt><dd>{story.ending}</dd></dl><div className="outline-tip">All chapter summaries come from the AI Planning Agent. Chapter 1 is written after approval.</div></aside></div>
  </div></main>
}

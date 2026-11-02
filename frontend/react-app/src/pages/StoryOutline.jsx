import { useState } from 'react'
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
  return Array.from({ length: count }, (_, index) => {
    const [title, summary] = index === count - 1 ? ['The Resolution', `The main conflict reaches a conclusion consistent with the ${story.ending?.toLowerCase() || 'chosen'} ending.`] : beats[index % beats.length]
    return { number: index + 1, title, summary }
  })
}

export default function StoryOutline({ story, onBack, onApproved }) {
  const [chapters, setChapters] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('ai-story-outline') || 'null')
      return cached?.storyKey === JSON.stringify(story) ? cached.chapters : draftOutline(story)
    } catch { return draftOutline(story) }
  })
  const [editing, setEditing] = useState(null)
  const [notice, setNotice] = useState('')
  const update = (index, field, value) => setChapters(prev => prev.map((chapter, i) => i === index ? { ...chapter, [field]: value } : chapter))
  const saveOutline = (items = chapters) => {
    localStorage.setItem('ai-story-outline', JSON.stringify({ storyKey: JSON.stringify(story), chapters: items }))
    setNotice('Outline saved in this browser.')
  }
  const reset = () => {
    if (!window.confirm('Replace your edits with a fresh sample outline?')) return
    const fresh = draftOutline(story)
    setChapters(fresh)
    setEditing(null)
    saveOutline(fresh)
  }
  const approve = () => {
    if (chapters.some(chapter => !chapter.title.trim() || !chapter.summary.trim())) {
      setNotice('Please add a title and summary for every chapter before approving.')
      return
    }
    saveOutline()
    localStorage.setItem('ai-story-approved-outline', JSON.stringify({ story, chapters, approvedAt: new Date().toISOString() }))
    setNotice('Outline approved and saved! Chapter generation will be connected to Django next.')
    onApproved?.(chapters)
  }
  return <main className="outline-page"><div className="outline-wrap">
    <button className="back-link" type="button" onClick={onBack}>← Back to Create Story</button>
    <div className="outline-heading"><span className="section-kicker">STEP 02 · STORY PLANNING</span><h1>Your Story <em>Outline.</em></h1><p>Review each chapter, edit the plot, and approve your plan before writing begins.</p></div>
    <div className="outline-layout"><section className="outline-panel">
      <div className="outline-panel-header"><div><span className="outline-tag">✦ PLANNING PREVIEW</span><h2>{story.title || 'Untitled Story'}</h2></div><span className="outline-count">{chapters.length} chapters</span></div>
      <p className="outline-disclaimer">This is a sample outline generated locally from your form. The AI Planning Agent is not connected yet.</p>
      <div className="outline-list">{chapters.map((chapter, index) => <article className="outline-chapter" key={chapter.number}>
        <div className="outline-step">{String(chapter.number).padStart(2, '0')}</div>
        <div className="outline-chapter-body">{editing === index ? <>
          <label>Chapter title<input value={chapter.title} onChange={e => update(index, 'title', e.target.value)} maxLength={100} /></label>
          <label>Chapter summary<textarea rows="3" value={chapter.summary} onChange={e => update(index, 'summary', e.target.value)} maxLength={600} /></label>
          <button type="button" className="outline-edit" onClick={() => { setEditing(null); saveOutline() }}>✓ Done Editing</button>
        </> : <><h3>Chapter {chapter.number}: {chapter.title}</h3><p>{chapter.summary}</p></>}</div>
        {editing !== index && <button type="button" className="outline-edit" onClick={() => setEditing(index)}>✎ Edit</button>}
      </article>)}</div>
      <div className="outline-actions"><button type="button" className="draft-button" onClick={reset}>↻ Reset Sample Outline</button><button type="button" className="draft-button" onClick={() => saveOutline()}>Save Outline</button><button type="button" className="primary-button" onClick={approve}>Approve Outline →</button></div>
      {notice && <p className="outline-notice" role="status">{notice}</p>}
    </section><aside className="outline-side"><span className="section-kicker">YOUR STORY</span><h3>{story.title || 'Untitled Story'}</h3><p>{story.description}</p><dl><dt>Genre</dt><dd>{story.genre}</dd><dt>Main character</dt><dd>{story.protagonist}</dd><dt>Setting</dt><dd>{story.setting || 'Not specified'}</dd><dt>Style</dt><dd>{story.style}</dd><dt>Ending</dt><dd>{story.ending}</dd></dl><div className="outline-tip">Next: Connect the Django Planning Agent to generate a unique outline from the story prompt.</div></aside></div>
  </div></main>
}

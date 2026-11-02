import { useEffect, useState } from 'react'
import './StoryReader.css'

const CHOICES = [
  { id: 'A', title: 'Enter the abandoned castle', detail: 'Explore the ancient halls and uncover their secrets.' },
  { id: 'B', title: 'Follow the mysterious stranger', detail: 'Discover who has been watching from the shadows.' },
  { id: 'C', title: 'Return to the village', detail: 'Seek advice before taking the next step.' },
]

function makeChapter(story, outline, number, choice) {
  const planned = outline[number - 1] || { title: `Chapter ${number}`, summary: 'The adventure continues.' }
  const hero = story.protagonist?.trim() || 'The traveler'
  const setting = story.setting?.trim() || 'a distant land'
  const branch = choice ? `After deciding to ${choice.title.toLowerCase()}, ${hero} followed that path, knowing the decision could change everything.` : `${hero} stood at the edge of ${setting}, uncertain what the next day would bring.`
  return {
    number,
    title: planned.title,
    text: `${planned.summary}\n\n${branch}\n\nA quiet wind carried a warning across the landscape. Every new discovery raised more questions, and the journey had only just begun.`,
    choice: choice?.id || null,
  }
}

export default function StoryReader({ story, outline, onBack, onStoryboard, onChaptersChange, initialChapters = [] }) {
  const key = `ai-story-reader-${JSON.stringify({ story, outline })}`
  const [chapters, setChapters] = useState(() => {
    if (initialChapters.length) return initialChapters
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null')
      if (Array.isArray(saved) && saved.length) return saved
    } catch { /* use sample */ }
    return [makeChapter(story, outline, 1)]
  })
  const [selected, setSelected] = useState('A')
  const [current, setCurrent] = useState(chapters.length - 1)
  const [notice, setNotice] = useState('')
  useEffect(() => { onChaptersChange?.(chapters) }, [chapters])
  const chapter = chapters[current]
  const isLatest = current === chapters.length - 1
  const finished = chapters.length >= outline.length

  function continueStory() {
    if (!isLatest) { setCurrent(current + 1); return }
    if (finished) { setNotice('You have reached the end of this outline.'); return }
    const choice = CHOICES.find(item => item.id === selected)
    const next = [...chapters, makeChapter(story, outline, chapters.length + 1, choice)]
    setChapters(next)
    setCurrent(next.length - 1)
    localStorage.setItem(key, JSON.stringify(next))
    setNotice(`Sample chapter ${next.length} created for path ${choice.id}.`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function save() {
    localStorage.setItem(key, JSON.stringify(chapters))
    setNotice('Story saved in this browser. Django persistence will be added later.')
  }

  return <main className="reader-page"><div className="reader-wrap">
    <button className="back-link" onClick={onBack} type="button">← Back to Outline</button>
    <div className="reader-heading"><span className="section-kicker">STEP 03 · STORY READER</span><h1>{story.title || 'Untitled Story'}</h1><p>{story.genre} · Chapter {chapter.number} of {outline.length}</p></div>
    <div className="reader-layout">
      <section className="reader-main">
        <div className="reader-banner"><span>✦ WRITING AGENT PREVIEW</span><span>Chapter {chapter.number} / {outline.length}</span></div>
        <h2>Chapter {chapter.number}: {chapter.title}</h2>
        <p className="reader-disclaimer">Demo text only — the Django Writing Agent, Review Agent, and RAG memory are not connected yet.</p>
        <div className="reader-text">{chapter.text.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}</div>
        <div className="reader-actions"><button className="draft-button" type="button" onClick={save}>Save Progress</button><button className="draft-button" type="button" onClick={() => onStoryboard?.(chapter)}>▣ Generate Storyboard</button></div>
        {notice && <p className="reader-notice" role="status">{notice}</p>}
      </section>
      <aside className="reader-side">
        <h3>Story Chapters</h3>
        <div className="reader-chapters">{chapters.map((item, i) => <button key={i} type="button" className={i === current ? 'selected' : ''} onClick={() => setCurrent(i)}>Chapter {item.number}: {item.title}</button>)}</div>
        <div className="reader-choices"><span className="section-kicker">YOUR STORY, YOUR CHOICE</span><h3>{finished ? 'The End' : 'What happens next?'}</h3>
          {isLatest && !finished && <><p>Choose a path to shape the next sample chapter.</p>{CHOICES.map(choice => <label className={selected === choice.id ? 'reader-choice active' : 'reader-choice'} key={choice.id}><input type="radio" name="branch" checked={selected === choice.id} onChange={() => setSelected(choice.id)} /><span><strong>{choice.id}. {choice.title}</strong><small>{choice.detail}</small></span></label>)}</>}
          <button className="primary-button reader-continue" type="button" disabled={finished && isLatest} onClick={continueStory}>{finished && isLatest ? 'Story Complete' : isLatest ? 'Generate Next Chapter →' : 'Read Next Chapter →'}</button>
        </div>
      </aside>
    </div>
  </div></main>
}

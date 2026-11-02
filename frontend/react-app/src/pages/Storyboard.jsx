import { useEffect, useMemo, useState } from 'react'
import './Storyboard.css'

const STYLES = ['Cinematic', 'Anime', 'Watercolor', 'Comic Book', 'Fantasy Art']
const RATIOS = ['16:9', '1:1', '9:16']

function scenesFromChapter(chapter, story, count, style, ratio) {
  const paragraphs = chapter.text.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean)
  return Array.from({ length: count }, (_, i) => ({
    id: `${chapter.number}-${i + 1}`,
    title: `Scene ${i + 1}: ${i === 0 ? 'Opening' : i === count - 1 ? 'Turning Point' : 'The Journey'}`,
    caption: paragraphs[i % Math.max(1, paragraphs.length)] || chapter.title,
    prompt: `${style} storyboard illustration, ${story.genre || 'fantasy'} story. ${paragraphs[i % Math.max(1, paragraphs.length)] || chapter.title}. Main character: ${story.protagonist || 'the hero'}. Setting: ${story.setting || 'fictional world'}. Consistent character appearance. Aspect ratio ${ratio}.`,
    version: 1,
  }))
}

export default function Storyboard({ story, chapters, initialChapter = 1, onBack, initialBoards = {}, onBoardsChange }) {
  const [chapterNumber, setChapterNumber] = useState(initialChapter)
  const [sceneCount, setSceneCount] = useState(4)
  const [style, setStyle] = useState('Cinematic')
  const [ratio, setRatio] = useState('16:9')
  const [includeCaptions, setIncludeCaptions] = useState(true)
  const storageKey = useMemo(() => `ai-storyboard-demo-${JSON.stringify({ title: story.title, protagonist: story.protagonist })}`, [story.title, story.protagonist])
  const [boards, setBoards] = useState(() => {
    if (Object.keys(initialBoards).length) return initialBoards
    try { return JSON.parse(localStorage.getItem(storageKey) || '{}') || {} } catch { return {} }
  })
  const [message, setMessage] = useState('')
  const chapter = chapters.find(c => c.number === Number(chapterNumber)) || chapters[0]
  const scenes = boards[chapter.number] || []

  useEffect(() => { setMessage('') }, [chapterNumber])
  useEffect(() => { onBoardsChange?.(boards) }, [boards])

  function generateScenes() {
    setBoards(prev => ({ ...prev, [chapter.number]: scenesFromChapter(chapter, story, Number(sceneCount), style, ratio) }))
    setMessage('Scene descriptions prepared. Image generation will be connected to Django later.')
  }

  function editScene(id, field, value) {
    setBoards(prev => ({ ...prev, [chapter.number]: (prev[chapter.number] || []).map(scene => scene.id === id ? { ...scene, [field]: value } : scene) }))
  }

  function regenerateScene(id) {
    setBoards(prev => ({ ...prev, [chapter.number]: (prev[chapter.number] || []).map(scene => scene.id === id ? { ...scene, version: scene.version + 1 } : scene) }))
    setMessage('Scene marked for regeneration. Real image regeneration requires the backend API.')
  }

  function saveStoryboard() {
    localStorage.setItem(storageKey, JSON.stringify(boards))
    setMessage('Storyboard scene descriptions saved in this browser.')
  }

  return <main className="board-page"><div className="board-wrap">
    <button type="button" className="back-link" onClick={onBack}>← Back to Story Reader</button>
    <div className="board-heading"><span className="section-kicker">STEP 04 · STORYBOARD STUDIO</span><h1>Bring Your Story to Life</h1><p>Plan illustrated panels from <strong>{story.title || 'your story'}</strong>. This is a frontend preview.</p></div>
    <div className="board-layout">
      <section className="board-controls" aria-label="Storyboard settings">
        <h2>Scene Settings</h2>
        <label>Chapter<select value={chapterNumber} onChange={e => setChapterNumber(Number(e.target.value))}>{chapters.map(c => <option key={c.number} value={c.number}>Chapter {c.number}: {c.title}</option>)}</select></label>
        <label>Number of Scenes<select value={sceneCount} onChange={e => setSceneCount(Number(e.target.value))}>{[2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n} scenes</option>)}</select></label>
        <label>Art Style<select value={style} onChange={e => setStyle(e.target.value)}>{STYLES.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Image Ratio<select value={ratio} onChange={e => setRatio(e.target.value)}>{RATIOS.map(s => <option key={s}>{s}</option>)}</select></label>
        <label className="board-checkbox"><input type="checkbox" checked={includeCaptions} onChange={e => setIncludeCaptions(e.target.checked)} /> Include captions</label>
        <button type="button" className="primary-button board-generate" onClick={generateScenes}>✦ Generate Scene Plan</button>
        <p className="board-help">No AI images are generated yet. This page prepares editable scene descriptions and image prompts.</p>
      </section>
      <section className="board-results" aria-label="Storyboard panels">
        <div className="board-results-heading"><div><span className="section-kicker">ILLUSTRATED SEQUENCE</span><h2>Chapter {chapter.number} Storyboard</h2></div><span className="board-counter">{scenes.length} scenes</span></div>
        {scenes.length === 0 ? <div className="board-empty"><span>▣</span><h3>Your storyboard starts here</h3><p>Choose your scene settings and click Generate Scene Plan to preview the storyboard layout.</p></div> : <div className="board-grid">{scenes.map((scene, i) => <article className="board-card" key={scene.id}>
          <div className={`board-placeholder ${ratio === '1:1' ? 'square' : ratio === '9:16' ? 'portrait' : ''}`}><span className="board-frame-number">0{i + 1}</span><div className="board-placeholder-symbol">✧</div><span>AI IMAGE PLACEHOLDER</span><small>{style} · {ratio}</small></div>
          <div className="board-card-body"><label>Scene Title<input value={scene.title} onChange={e => editScene(scene.id, 'title', e.target.value)} /></label>{includeCaptions && <label>Caption<textarea rows={3} value={scene.caption} onChange={e => editScene(scene.id, 'caption', e.target.value)} /></label>}<details><summary>View / Edit Image Prompt</summary><textarea rows={5} value={scene.prompt} onChange={e => editScene(scene.id, 'prompt', e.target.value)} /></details><button type="button" className="board-outline-btn" onClick={() => regenerateScene(scene.id)}>↻ Regenerate Image (demo)</button></div>
        </article>)}</div>}
        {scenes.length > 0 && <div className="board-footer-actions"><button className="primary-button" type="button" onClick={saveStoryboard}>Save Storyboard</button></div>}
        {message && <p className="board-message" role="status">{message}</p>}
      </section>
    </div>
  </div></main>
}

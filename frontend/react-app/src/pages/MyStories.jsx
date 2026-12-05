import './MyStories.css'
import { useEffect, useMemo, useState } from 'react'
import { getStories, deleteStory as deleteStoryApi } from '../utils/api'

function toLibraryItem(s) {
  return {
    id: s.id,
    story: { ...s, chapters: s.number_of_chapters },
    outline: s.outline || [],
    chapters: s.chapters || [],
    boards: {},
    updatedAt: s.updated_at,
  }
}

export default function MyStories({ onCreate, onOpen, onStoryboard }) {
  const [stories, setStories] = useState([])
  useEffect(() => {
    getStories()
      .then(data => setStories(data.map(toLibraryItem)))
      .catch(() => {})
}, [])
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('All genres')
  const [confirmId, setConfirmId] = useState(null)
  const genres = useMemo(() => ['All genres', ...new Set(stories.map(item => item.story?.genre).filter(Boolean))], [stories])
  const visible = stories.filter(item => {
    const name = (item.story?.title || 'Untitled Story').toLowerCase()
    return name.includes(query.toLowerCase()) && (genre === 'All genres' || item.story?.genre === genre)
  })
  async function deleteStory(id) {
    await deleteStoryApi(id)
    setStories(old => old.filter(item => item.id !== id))
    setConfirmId(null)
  }
  return <main className="library-page"><div className="library-wrap">
    <div className="library-top"><div><span className="section-kicker">YOUR CREATIVE COLLECTION</span><h1>My Stories</h1><p>Continue writing, revisit your choices, and return to your storyboard scenes.</p></div><button className="primary-button" onClick={onCreate} type="button">+ Create New Story</button></div>
    <div className="library-tools"><label className="library-search">Search stories<input type="search" placeholder="Search by title..." value={query} onChange={event => setQuery(event.target.value)} /></label><label>Genre<select value={genre} onChange={event => setGenre(event.target.value)}>{genres.map(value => <option key={value}>{value}</option>)}</select></label><span className="library-count">{visible.length} {visible.length === 1 ? 'story' : 'stories'}</span></div>
    {visible.length === 0 ? <section className="library-empty"><div className="library-empty-icon">✧</div><h2>{stories.length ? 'No matching stories' : 'Your library is waiting'}</h2><p>{stories.length ? 'Try a different title or genre.' : 'Create your first story and approve its outline to save it here.'}</p><button type="button" className="primary-button" onClick={onCreate}>Create Story →</button></section> : <div className="library-grid">{visible.map(item => {
      const chapters = item.chapters || []
      const total = item.outline?.length || Number(item.story?.chapters) || 1
      const sceneCount = Object.values(item.boards || {}).reduce((sum, value) => sum + (Array.isArray(value) ? value.length : 0), 0)
      return <article className="library-card" key={item.id}>
        <div className="library-cover"><span>✦</span><small>{item.story?.genre || 'Story'}</small></div>
        <div className="library-card-body"><div className="library-card-heading"><h2>{item.story?.title || 'Untitled Story'}</h2><span className="library-status">{chapters.length >= total ? 'Complete' : 'In progress'}</span></div><p className="library-description">{item.story?.description || 'Your next adventure awaits.'}</p><div className="library-stats"><span>◫ {chapters.length}/{total} chapters</span><span>▣ {sceneCount} scenes</span></div><div className="library-progress"><div style={{ width: `${Math.min(100, chapters.length / total * 100)}%` }} /></div><small className="library-date">Updated {new Date(item.updatedAt).toLocaleDateString()}</small>
          <div className="library-actions"><button className="primary-button" type="button" onClick={() => onOpen(item)}>Continue →</button><button className="library-secondary" type="button" onClick={() => onStoryboard(item)} disabled={!chapters.length}>Storyboard</button><button className="library-delete" type="button" onClick={() => setConfirmId(item.id)}>Delete</button></div>
        </div>
      </article>
    })}</div>}
    {confirmId && <div className="library-overlay" role="presentation" onMouseDown={() => setConfirmId(null)}><div className="library-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title" onMouseDown={e => e.stopPropagation()}><h2 id="delete-title">Delete this story?</h2><p>This removes the saved story from this browser. This cannot be undone.</p><div><button type="button" className="library-secondary" onClick={() => setConfirmId(null)}>Cancel</button><button type="button" className="library-danger" onClick={() => deleteStory(confirmId)}>Delete Story</button></div></div></div>}
  </div></main>
}

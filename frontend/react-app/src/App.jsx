import { Login, Register, ForgotPassword } from './pages/AuthPages'
import { useEffect, useState } from 'react'
import MyStories from './pages/MyStories'
import { saveStory } from './utils/storyLibrary'
import './App.css'
import CreateStory from './pages/CreateStory'
import StoryOutline from './pages/StoryOutline'
import StoryReader from './pages/StoryReader'
import Storyboard from './pages/Storyboard'
import { clearToken, currentUser, getToken, logout } from './utils/api'

const features = [
  { icon: '✦', title: 'Multi-Agent Story Generation', description: 'Plan, write, and review stories with specialized AI agents.' },
  { icon: '◈', title: 'RAG Story Memory', description: 'Keep characters, events, and details consistent across chapters.' },
  { icon: '⑂', title: 'Interactive Story Branching', description: 'Choose what happens next and explore alternate story paths.' },
  { icon: '▣', title: 'AI Storyboard Generator', description: 'Turn important story moments into illustrated scenes.' },
]

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [page, setPage] = useState('home')
  const [storyData, setStoryData] = useState(null)
  const [activeId, setActiveId] = useState(null)
  const [savedChapters, setSavedChapters] = useState([])
  const [savedBoards, setSavedBoards] = useState({})
  const [approvedChapters, setApprovedChapters] = useState(null)
  const [storyboardChapters, setStoryboardChapters] = useState([])
  const [storyboardInitialChapter, setStoryboardInitialChapter] = useState(1)
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('storyforge_user')) } catch { return null } })

  useEffect(() => {
    if (getToken()) currentUser().then(data => setUser(data.user || data)).catch(() => { clearToken(); setUser(null) })
  }, [])

  function handleAuthenticated(data) {
    localStorage.setItem('storyforge_token', data.token)
    localStorage.setItem('storyforge_user', JSON.stringify(data.user))
    setUser(data.user)
    setPage('home')
    window.scrollTo(0, 0)
  }

  async function handleLogout() {
    try { await logout() } catch { /* token may already be invalid */ }
    clearToken(); setUser(null); setPage('home')
  }

  function openCreate() {
    setActiveId(null)
    setStoryData(null)
    setApprovedChapters(null)
    setSavedChapters([])
    setSavedBoards({})
    setStoryboardChapters([])
    setPage('create')
    setMenuOpen(false)
    window.scrollTo(0, 0)
  }

  function openStoryboard(chapter) {
    setStoryboardInitialChapter(chapter?.number || 1)
    setPage('storyboard')
    window.scrollTo(0, 0)
  }

  function openLibrary() {
    setPage('library')
    setMenuOpen(false)
    window.scrollTo(0, 0)
  }

  function openSaved(item, showStoryboard = false) {
    setActiveId(item.id)
    setStoryData(item.story)
    setApprovedChapters(item.outline)
    setSavedChapters(item.chapters || [])
    setSavedBoards(item.boards || {})
    setStoryboardChapters(item.chapters || [])
    setStoryboardInitialChapter(1)
    setPage(showStoryboard && item.chapters?.length ? 'storyboard' : 'reader')
    window.scrollTo(0, 0)
  }

  function approveOutline(chapters, backendStory) {
    const record = saveStory({ id: activeId, story: storyData, outline: chapters, chapters: [], boards: {} })
    setActiveId(storyData?.id || record.id)
    setApprovedChapters(chapters)
    setStoryData(old => ({ ...old, backendStory }))
    setSavedChapters(backendStory?.chapters || [])
    setSavedBoards({})
    setStoryboardChapters(backendStory?.chapters || [])
    setPage('reader')
    window.scrollTo(0, 0)
  }

  function updateChapters(chapters) {
    setStoryboardChapters(chapters)
    setSavedChapters(chapters)
    if (activeId && storyData && approvedChapters) saveStory({ id: activeId, story: storyData, outline: approvedChapters, chapters, boards: savedBoards })
  }

  function updateBoards(boards) {
    setSavedBoards(boards)
    if (activeId && storyData && approvedChapters) saveStory({ id: activeId, story: storyData, outline: approvedChapters, chapters: savedChapters, boards })
  }

  function openAuth(target) { setPage(target); setMenuOpen(false); window.scrollTo(0, 0) }

  function comingSoon(page) {
    setNotice(`${page} page is coming next!`)
    setMenuOpen(false)
  }

  return (
    <div className="site-shell">
      <header className="navbar">
        <a className="brand" href="#home" onClick={() => setPage('home')}><span className="brand-mark">✦</span> AI Story <span>Studio</span></a>
        <button className="menu-toggle" type="button" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>☰</button>
        <nav className={menuOpen ? 'nav-links open' : 'nav-links'} aria-label="Main navigation">
          <a className={page === 'home' ? 'active' : ''} href="#home" onClick={() => { setPage('home'); setMenuOpen(false) }}>Home</a>
          <button type="button" onClick={openCreate}>Create Story</button>
          <button type="button" onClick={openLibrary}>My Stories</button>
          <button type="button" onClick={() => storyData && storyboardChapters.length ? openStoryboard() : setNotice('Create a story and generate a chapter first to open Storyboard Studio.')}>Storyboard Studio</button>
        </nav>
        {user ? <div className="account-actions"><span className="welcome">Hi, {user.username}</span><button className="login-button" type="button" onClick={handleLogout}>Log Out</button></div> : <button className="login-button" type="button" onClick={() => openAuth('login')}>Log In <span>↗</span></button>}
      </header>

      {page === 'login' ? <Login onNavigate={openAuth} onAuthenticated={handleAuthenticated} /> : page === 'register' ? <Register onNavigate={openAuth} onAuthenticated={handleAuthenticated} /> : page === 'forgot' ? <ForgotPassword onNavigate={openAuth} /> : page === 'library' ? <MyStories onCreate={openCreate} onOpen={item => openSaved(item)} onStoryboard={item => openSaved(item, true)} /> : page === 'storyboard' && storyData && storyboardChapters.length ? <Storyboard story={storyData} storyId={activeId} chapters={storyboardChapters} initialChapter={storyboardInitialChapter} initialBoards={savedBoards} onBoardsChange={updateBoards} onBack={() => { setPage('reader'); window.scrollTo(0, 0) }} /> : page === 'reader' && storyData && approvedChapters ? <StoryReader key={activeId || 'new'} story={storyData} outline={approvedChapters} storyId={activeId} initialChapters={savedChapters.length ? savedChapters : storyData.backendStory?.chapters || []} onBack={() => setPage('outline')} onStoryboard={openStoryboard} onChaptersChange={updateChapters} /> : page === 'outline' && storyData ? <StoryOutline key={JSON.stringify(storyData)} story={storyData} onBack={() => setPage('create')} onApproved={approveOutline} /> : page === 'create' ? <CreateStory onBack={() => setPage('home')} onGenerateOutline={data => { setActiveId(data.id || null); setStoryData(data); setPage('outline'); window.scrollTo(0, 0) }} /> : <main id="home">
        <section className="hero">
          <div className="hero-glow glow-one" aria-hidden="true" />
          <div className="hero-glow glow-two" aria-hidden="true" />
          <div className="hero-content">
            <div className="eyebrow"><span className="status-dot" /> YOUR IMAGINATION, UNLIMITED</div>
            <h1>Every Great Story<br />Starts with <em>You.</em></h1>
            <p className="hero-description">Create extraordinary stories with AI, shape the plot through your choices, and bring every scene to life with stunning storyboards.</p>
            <div className="hero-actions">
              <button className="primary-button" type="button" onClick={openCreate}>Create Your Story <span>→</span></button>
              <a className="secondary-button" href="#features">Explore Features <span>↓</span></a>
            </div>
            <div className="hero-footnote"><span>✧</span> Plan your story <span>✧</span> Choose your path <span>✧</span> Visualize scenes</div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="moon" />
            <div className="mountain mountain-back" />
            <div className="mountain mountain-front" />
            <div className="castle"><i className="tower left"/><i className="tower center"/><i className="tower right"/><i className="castle-base"/></div>
            <div className="star star-one">✦</div><div className="star star-two">✧</div><div className="star star-three">✦</div>
          </div>
        </section>

        <section id="features" className="features-section">
          <div className="section-heading"><span className="section-kicker">THE CREATIVE TOOLKIT</span><h2>One Studio. Endless Possibilities.</h2><p>From your first idea to a fully illustrated adventure, everything you need to tell your story.</p></div>
          <div className="feature-grid">
            {features.map((feature, index) => (
              <article className="feature-card" key={feature.title}>
                <div className="feature-icon">{feature.icon}</div>
                <span className="feature-number">0{index + 1}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="bottom-cta"><div><span className="section-kicker">YOUR NEXT ADVENTURE AWAITS</span><h2>Ready to write your own world?</h2><p>Start with a single idea. See where the story takes you.</p></div><button className="primary-button" type="button" onClick={openCreate}>Start Creating <span>→</span></button></section>
      </main>}
      <footer className="footer"><span>✦ AI Story Studio</span><span>CSC 603 Capstone Project · 2026</span></footer>
      {notice && <div className="toast" role="status">{notice}<button type="button" aria-label="Dismiss notification" onClick={() => setNotice('')}>×</button></div>}
    </div>
  )
}

export default App

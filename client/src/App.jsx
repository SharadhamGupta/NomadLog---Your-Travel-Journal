import { Link, Route, Routes } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useAuth } from './auth/AuthContext.jsx'
import { LoginPage, ProfilePage, RegisterPage } from './auth/AuthPages.jsx'
import { DiscoverPage, EditJournalPage, JournalDetailPage, NewJournalPage, PublicProfilePage } from './journals/JournalPages.jsx'
import SavedJournalsPage from './journals/SavedJournalsPage.jsx'
import './App.css'

function HomePage() {
  return (
    <main className="hero page-shell">
      <p className="eyebrow">A journal for the road ahead</p>
      <h1>Keep the places that changed you.</h1>
      <p className="hero-copy">
        NomadLog gives every journey a home for its stories, photographs, and small unforgettable details.
      </p>
      <div className="hero-actions">
        <Link className="button button-primary" to="/discover">Explore journals</Link>
        <Link className="button button-secondary" to="/about">How it works</Link>
      </div>
    </main>
  )
}

function AboutPage() {
  return (
    <main className="page-shell content-page">
      <p className="eyebrow">NomadLog MVP</p>
      <h1>Travel memories, properly kept.</h1>
      <p className="hero-copy">Create a rich journal, add photographs, and preserve the journey in one place.</p>
    </main>
  )
}

function App() {
  const { user } = useAuth()
  const [theme, setTheme] = useState(() => localStorage.getItem('nomadlog-theme') || 'light')
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('nomadlog-theme', theme) }, [theme])
  return (
    <div className="app">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header page-shell">
        <Link className="brand" to="/">Nomad<span>Log</span></Link>
        <nav aria-label="Primary navigation">
          <Link to="/discover">Discover</Link>
          {user && <Link to="/journals/new">Write</Link>}
          {user && <Link to="/saved">Saved</Link>}
          <Link to="/about">About</Link>
          <Link to={user ? '/profile' : '/login'}>{user ? 'Profile' : 'Sign in'}</Link>
          <button className="theme-toggle" onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}>{theme === 'light' ? '☾' : '☀'}</button>
        </nav>
      </header>
      <div id="main-content"><Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/discover" element={<DiscoverPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/journals/new" element={<NewJournalPage />} />
        <Route path="/journals/:journalId/edit" element={<EditJournalPage />} />
        <Route path="/journals/:journalId" element={<JournalDetailPage />} />
        <Route path="/users/:username" element={<PublicProfilePage />} />
        <Route path="/saved" element={<SavedJournalsPage />} />
      </Routes></div>
      <footer className="site-footer page-shell">NomadLog · Your journeys, in your words.</footer>
    </div>
  )
}

export default App

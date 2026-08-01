import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { getApiError, userApi } from '../api/client.js'
import { useAuth } from '../auth/AuthContext.jsx'

export default function SavedJournalsPage() {
  const { user } = useAuth(); const [result, setResult] = useState({ data: [] }); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  useEffect(() => { if (!user) return; userApi.bookmarks().then(({ data }) => setResult(data)).catch((requestError) => setError(getApiError(requestError))).finally(() => setLoading(false)) }, [user])
  if (!user) return <Navigate to="/login" replace />
  return <main className="page-shell content-page discover-page"><p className="eyebrow">Your reading list</p><h1>Saved for later.</h1><p className="hero-copy">Keep the journeys that made you want to go somewhere new.</p>{loading && <p>Loading saved journals…</p>}{error && <p className="form-error">{error}</p>}{!loading && !error && result.data.length === 0 && <p className="empty-state">You have not saved a journal yet. <Link to="/discover">Explore stories.</Link></p>}<div className="journal-grid">{result.data.map((journal) => <article className="journal-card" key={journal.id}>{journal.coverImage && <img src={journal.coverImage.url} alt={journal.coverImage.altText || journal.title} loading="lazy" />}<div className="journal-card-body"><p className="card-meta">{journal.destination || journal.country} · {journal.travelDate}</p><h2><Link to={`/journals/${journal.id}`}>{journal.title}</Link></h2><p>{journal.description}</p></div></article>)}</div></main>
}


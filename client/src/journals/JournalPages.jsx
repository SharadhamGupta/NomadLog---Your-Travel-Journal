import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getApiError, journalApi, socialApi, userApi } from '../api/client.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useJournalDraft } from '../hooks/useJournalDraft.js'

function JournalForm({ existing }) {
  const { user } = useAuth(); const navigate = useNavigate()
  const draftKey = user ? `nomadlog-journal-draft-${user.id}` : 'nomadlog-journal-draft-anonymous'
  const { savedDraft, saveDraft, clearDraft } = useJournalDraft(draftKey)
  const emptyForm = { title: '', description: '', story: '', destination: '', country: '', city: '', travelDate: '', visibility: 'public', tags: '' }
  const [form, setForm] = useState(existing || emptyForm)
  const [files, setFiles] = useState([]); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [draftRestored, setDraftRestored] = useState(false); const [uploadProgress, setUploadProgress] = useState(0)
  const [gallery, setGallery] = useState(existing?.images || []); const [mediaBusy, setMediaBusy] = useState(false)
  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  useEffect(() => {
    if (existing || draftRestored) return undefined
    const timer = setTimeout(() => { if (form.title || form.story || form.destination) saveDraft(form) }, 400)
    return () => clearTimeout(timer)
  }, [draftRestored, existing, form, saveDraft])
  useEffect(() => {
    if (existing) return undefined
    const warn = (event) => { if (form.title || form.story || form.destination) { event.preventDefault(); event.returnValue = '' } }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [existing, form])
  if (!user) return <Navigate to="/login" replace />
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('')
    try {
      const payload = { ...form, tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean) }
      delete payload.tagsString
      const result = existing ? await journalApi.update(existing.id, payload) : await journalApi.create(payload)
      const journal = result.data.data
      if (files.length) {
        const upload = new FormData(); files.forEach((file) => upload.append('images', file)); upload.append('altTexts', JSON.stringify(files.map((file) => file.name)))
        await journalApi.uploadImages(journal.id, upload, (event) => setUploadProgress(event.total ? Math.round((event.loaded / event.total) * 100) : 0))
      }
      clearDraft()
      navigate(`/journals/${journal.id}`)
    } catch (requestError) { setError(getApiError(requestError)) }
    finally { setBusy(false) }
  }
  async function updateImage(image, payload) {
    setMediaBusy(true); setError('')
    try { const { data } = await journalApi.updateImage(existing.id, image.id, payload); setGallery((current) => current.map((item) => item.id === image.id ? data.data : item)) }
    catch (requestError) { setError(getApiError(requestError)) }
    finally { setMediaBusy(false) }
  }
  async function removeImage(image) {
    if (!window.confirm('Remove this image from the journal?')) return
    setMediaBusy(true); setError('')
    try { await journalApi.removeImage(existing.id, image.id); setGallery((current) => current.filter((item) => item.id !== image.id)) }
    catch (requestError) { setError(getApiError(requestError)) }
    finally { setMediaBusy(false) }
  }
  async function moveImage(image, direction) {
    const index = gallery.findIndex((item) => item.id === image.id); const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= gallery.length) return
    await updateImage(image, { position: nextIndex })
    setGallery((current) => { const next = [...current]; const [moved] = next.splice(index, 1); next.splice(nextIndex, 0, moved); return next })
  }
  return <main className="page-shell content-page journal-editor">
    <p className="eyebrow">{existing ? 'Refine your memory' : 'Start a journal'}</p>
    <h1>{existing ? 'Edit your story.' : 'Give the journey a home.'}</h1>
    {!existing && savedDraft && !draftRestored && <div className="draft-banner" role="status"><span>We found an unfinished journal from {savedDraft.savedAt ? new Date(savedDraft.savedAt).toLocaleString() : 'earlier'}.</span><button type="button" className="button button-secondary" onClick={() => { setForm(savedDraft); setDraftRestored(true) }}>Restore draft</button><button type="button" className="draft-dismiss" onClick={clearDraft}>Discard</button></div>}
    <form className="journal-form" onSubmit={submit}>
      <label>Title <span className="field-help">A specific title helps readers choose your story.</span><input name="title" value={form.title} onChange={update} required maxLength="120" /><span className="field-count">{form.title.length}/120</span></label>
      <label>Short description<input name="description" value={form.description} onChange={update} maxLength="300" /></label>
      <div className="form-grid"><label>Destination<input name="destination" value={form.destination} onChange={update} /></label><label>Country<input name="country" value={form.country} onChange={update} required /></label><label>City<input name="city" value={form.city} onChange={update} /></label><label>Travel date<input name="travelDate" type="date" value={form.travelDate} onChange={update} required /></label></div>
      <label>Tags <span className="field-help">comma-separated</span><input name="tags" value={form.tags} onChange={update} placeholder="mountains, slow travel" /></label>
      <label>Visibility<select name="visibility" value={form.visibility} onChange={update}><option value="public">Public</option><option value="private">Private</option></select></label>
      <label>Your story <span className="field-help">What would you want to remember five years from now?</span><textarea name="story" value={form.story} onChange={update} rows="10" required maxLength="20000" /><span className="field-count">{form.story.length}/20,000</span></label>
      {!existing && <label>Photos <span className="field-help">JPEG, PNG, or WebP · 5 MB each · 20 maximum</span><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => setFiles([...event.target.files].slice(0, 20))} /></label>}
      {existing && <section className="gallery-manager" aria-label="Manage journal photos"><h2>Photos</h2>{gallery.length === 0 && <p className="field-help">No photos uploaded yet.</p>}{gallery.map((image, index) => <div className="gallery-row" key={image.id}><img src={image.url} alt={image.altText || existing.title} /><div className="gallery-row-fields"><label>Alt text<input value={image.altText || ''} onChange={(event) => setGallery((current) => current.map((item) => item.id === image.id ? { ...item, altText: event.target.value } : item))} onBlur={(event) => updateImage(image, { altText: event.target.value })} /></label><div className="gallery-actions"><button type="button" className="button button-secondary" disabled={mediaBusy || index === 0} onClick={() => moveImage(image, -1)}>Move left</button><button type="button" className="button button-secondary" disabled={mediaBusy || index === gallery.length - 1} onClick={() => moveImage(image, 1)}>Move right</button><button type="button" className="button button-danger" disabled={mediaBusy} onClick={() => removeImage(image)}>Remove</button></div></div></div>)}</section>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {uploadProgress > 0 && uploadProgress < 100 && <p className="upload-progress" role="status">Uploading photos: {uploadProgress}%</p>}
      <button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : existing ? 'Save changes' : 'Publish journal'}</button>
    </form>
  </main>
}

export function NewJournalPage() { return <JournalForm /> }

function JournalCard({ journal }) {
  return <article className="journal-card">
    {journal.coverImage && <img src={journal.coverImage.url} alt={journal.coverImage.altText || journal.title} loading="lazy" />}
    <div className="journal-card-body"><p className="card-meta">{journal.destination || journal.country} · {journal.travelDate}</p><h2><Link to={`/journals/${journal.id}`}>{journal.title}</Link></h2><p>{journal.description || 'A journey recorded in the NomadLog archive.'}</p><small>{journal.likeCount} likes · {journal.commentCount} comments</small></div>
  </article>
}

export function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(() => ({ q: searchParams.get('q') || '', country: searchParams.get('country') || '', tag: searchParams.get('tag') || '', sort: searchParams.get('sort') || 'newest', page: Number(searchParams.get('page') || 1) }))
  const [result, setResult] = useState({ data: [], pagination: { page: 1, total: 0, hasNextPage: false } }); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  useEffect(() => {
    const params = Object.entries(query).filter(([key, value]) => value && !(key === 'sort' && value === 'newest') && !(key === 'page' && value === 1)).reduce((accumulator, [key, value]) => { accumulator[key] = value; return accumulator }, {})
    setSearchParams(params, { replace: true })
    let active = true
    const timer = setTimeout(() => {
      journalApi.list({ ...query, limit: 10 }).then(({ data }) => { if (active) setResult(data) }).catch((requestError) => { if (active) setError(getApiError(requestError)) }).finally(() => { if (active) setLoading(false) })
    }, query.q ? 300 : 0)
    return () => { active = false; clearTimeout(timer) }
  }, [query, setSearchParams])
  function update(event) { setError(''); setLoading(true); setQuery((current) => ({ ...current, [event.target.name]: event.target.value, page: 1 })) }
  function clearFilters() { setError(''); setLoading(true); setQuery({ q: '', country: '', tag: '', sort: 'newest', page: 1 }) }
  const activeFilters = [['q', query.q, 'Search'], ['country', query.country, 'Country'], ['tag', query.tag, 'Tag']].filter(([, value]) => value)
  return <main className="page-shell content-page discover-page">
    <p className="eyebrow">Public journals</p><h1>Find your next story.</h1><p className="hero-copy">Travel slowly through memories from people who went before you.</p>
    <form className="discovery-controls" onSubmit={(event) => event.preventDefault()}><input name="q" value={query.q} onChange={update} placeholder="Search places, stories, tags…" aria-label="Search journals" /><input name="country" value={query.country} onChange={update} placeholder="Country" aria-label="Filter by country" /><input name="tag" value={query.tag} onChange={update} placeholder="Tag" aria-label="Filter by tag" /><select name="sort" value={query.sort} onChange={update} aria-label="Sort journals"><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="mostLiked">Most liked</option><option value="mostCommented">Most commented</option></select></form>
    {(activeFilters.length > 0 || query.sort !== 'newest') && <div className="filter-row" aria-label="Active filters">{activeFilters.map(([key, value, label]) => <button type="button" className="filter-chip" key={key} onClick={() => { setLoading(true); setQuery((current) => ({ ...current, [key]: '', page: 1 })) }}>{label}: {value} ×</button>)}{query.sort !== 'newest' && <button type="button" className="filter-chip" onClick={() => { setLoading(true); setQuery((current) => ({ ...current, sort: 'newest', page: 1 })) }}>Sort: {query.sort} ×</button>}<button type="button" className="clear-filters" onClick={clearFilters}>Clear all</button></div>}
    {loading && <p>Loading journals…</p>}{error && <p className="form-error" role="alert">{error}</p>}{!loading && !error && result.data.length === 0 && <p className="empty-state">No public journals match those filters.</p>}
    <div className="journal-grid">{result.data.map((journal) => <JournalCard key={journal.id} journal={journal} />)}</div>
    {result.pagination.total > 0 && <div className="pagination"><button className="button button-secondary" disabled={query.page <= 1 || loading} onClick={() => { setLoading(true); setQuery((current) => ({ ...current, page: current.page - 1 })) }}>Previous</button><span>Page {result.pagination.page} · {result.pagination.total} journals</span><button className="button button-secondary" disabled={!result.pagination.hasNextPage || loading} onClick={() => { setLoading(true); setQuery((current) => ({ ...current, page: current.page + 1 })) }}>Next</button></div>}
  </main>
}

export function PublicProfilePage() {
  const { username } = useParams(); const [profile, setProfile] = useState(null); const [error, setError] = useState('')
  useEffect(() => { userApi.publicProfile(username).then(({ data }) => setProfile(data.data)).catch((requestError) => setError(getApiError(requestError))) }, [username])
  if (error) return <main className="page-shell content-page"><p className="form-error">{error}</p></main>
  if (!profile) return <main className="page-shell content-page"><p>Loading profile…</p></main>
  return <main className="page-shell content-page public-profile"><p className="eyebrow">Traveler profile</p><h1>{profile.name}.</h1><p className="hero-copy">@{profile.username} · {profile.country || 'Everywhere'}</p><p className="profile-bio">{profile.bio || 'A NomadLog traveler.'}</p><h2 className="section-title">Public journals</h2><div className="journal-grid">{profile.journals.map((journal) => <JournalCard key={journal.id} journal={journal} />)}</div></main>
}

export function JournalDetailPage() {
  const { journalId } = useParams(); const { user } = useAuth(); const navigate = useNavigate()
  const [journal, setJournal] = useState(null); const [comments, setComments] = useState([]); const [commentText, setCommentText] = useState(''); const [editingComment, setEditingComment] = useState(null); const [editText, setEditText] = useState(''); const [error, setError] = useState(''); const [socialError, setSocialError] = useState(''); const [busy, setBusy] = useState(false)
  useEffect(() => { journalApi.get(journalId).then(({ data }) => setJournal(data.data)).catch((requestError) => setError(getApiError(requestError))) }, [journalId])
  useEffect(() => { socialApi.comments(journalId, { limit: 50 }).then(({ data }) => setComments(data.data)).catch(() => {}) }, [journalId])
  if (error) return <main className="page-shell content-page"><p className="form-error">{error}</p><Link to="/discover">Back to discovery</Link></main>
  if (!journal) return <main className="page-shell content-page"><p>Loading journal…</p></main>
  const isOwner = user?.id === journal.author?.id
  async function toggleLike() {
    if (!user) { navigate('/login'); return }
    setSocialError(''); setBusy(true)
    try { const { data } = journal.viewerHasLiked ? await socialApi.unlike(journal.id) : await socialApi.like(journal.id); setJournal((current) => ({ ...current, ...data.data })) }
    catch (requestError) { setSocialError(getApiError(requestError)) }
    finally { setBusy(false) }
  }
  async function toggleSaved() {
    if (!user) { navigate('/login'); return }
    setSocialError(''); setBusy(true)
    try { const { data } = journal.viewerHasSaved ? await socialApi.unsave(journal.id) : await socialApi.save(journal.id); setJournal((current) => ({ ...current, ...data.data })) }
    catch (requestError) { setSocialError(getApiError(requestError)) }
    finally { setBusy(false) }
  }
  async function addComment(event) {
    event.preventDefault(); if (!user) { navigate('/login'); return }
    setSocialError(''); setBusy(true)
    try { const { data } = await socialApi.addComment(journal.id, { text: commentText }); setComments((current) => [...current, data.data]); setCommentText(''); setJournal((current) => ({ ...current, commentCount: current.commentCount + 1 })) }
    catch (requestError) { setSocialError(getApiError(requestError)) }
    finally { setBusy(false) }
  }
  async function deleteComment(comment) { try { await socialApi.deleteComment(comment.id); setComments((current) => current.filter((item) => item.id !== comment.id)); setJournal((current) => ({ ...current, commentCount: Math.max(0, current.commentCount - 1) })) } catch (requestError) { setSocialError(getApiError(requestError)) } }
  async function editComment(event) { event.preventDefault(); try { const { data } = await socialApi.editComment(editingComment, { text: editText }); setComments((current) => current.map((item) => item.id === editingComment ? data.data : item)); setEditingComment(null) } catch (requestError) { setSocialError(getApiError(requestError)) } }
  async function remove() { if (!window.confirm('Delete this journal permanently?')) return; await journalApi.remove(journal.id); navigate('/discover') }
  return <main className="page-shell content-page journal-detail">
    <Link className="back-link" to="/discover">← Discover</Link><p className="eyebrow">{journal.destination || journal.country}</p><h1>{journal.title}</h1><p className="hero-copy">By @{journal.author?.username} · {journal.travelDate}</p>
    {journal.coverImage && <img className="journal-cover" src={journal.coverImage.url} alt={journal.coverImage.altText || journal.title} />}
    <p className="journal-story">{journal.story}</p>
    {journal.images?.length > 0 && <div className="image-grid">{journal.images.map((image) => <img key={image.id} src={image.url} alt={image.altText || journal.title} loading="lazy" />)}</div>}
    <section className="social-section" aria-label="Journal interactions"><div className="social-summary"><button className={`like-button ${journal.viewerHasLiked ? 'liked' : ''}`} onClick={toggleLike} disabled={busy}>{journal.viewerHasLiked ? '♥ Liked' : '♡ Like'} · {journal.likeCount}</button><button className={`save-button ${journal.viewerHasSaved ? 'saved' : ''}`} onClick={toggleSaved} disabled={busy}>{journal.viewerHasSaved ? '▣ Saved' : '□ Save'}</button><span>{journal.commentCount} comments</span></div>{socialError && <p className="form-error" role="alert">{socialError}</p>}<div className="comments-list">{comments.map((comment) => <article className="comment" key={comment.id}><div><strong>{comment.author.name || comment.author.username}</strong>{editingComment === comment.id ? <form className="comment-edit" onSubmit={editComment}><textarea value={editText} onChange={(event) => setEditText(event.target.value)} maxLength="1000" rows="2" required /><button className="comment-delete" type="submit">Save</button><button className="comment-delete" type="button" onClick={() => setEditingComment(null)}>Cancel</button></form> : <p>{comment.text}</p>}</div>{user?.id === comment.author.id && editingComment !== comment.id && <span><button className="comment-delete" onClick={() => { setEditingComment(comment.id); setEditText(comment.text) }}>Edit</button><button className="comment-delete" onClick={() => deleteComment(comment)}>Delete</button></span>}</article>)}</div>{user ? <form className="comment-form" onSubmit={addComment}><textarea value={commentText} onChange={(event) => setCommentText(event.target.value)} placeholder="Add a thoughtful note…" maxLength="1000" rows="3" required aria-label="Comment" /><button className="button button-primary" disabled={busy}>Post comment</button></form> : <p className="auth-switch"><Link to="/login">Sign in</Link> to like, save, or comment.</p>}</section>
    {isOwner && <div className="journal-actions"><Link className="button button-secondary" to={`/journals/${journal.id}/edit`}>Edit journal</Link><button className="button button-danger" onClick={remove}>Delete</button></div>}
  </main>
}

export function EditJournalPage() {
  const { journalId } = useParams(); const [journal, setJournal] = useState(null); const [error, setError] = useState('')
  useEffect(() => { journalApi.get(journalId).then(({ data }) => setJournal({ ...data.data, tags: data.data.tags.join(', ') })).catch((requestError) => setError(getApiError(requestError))) }, [journalId])
  if (error) return <main className="page-shell content-page"><p className="form-error">{error}</p></main>
  return journal ? <JournalForm existing={journal} /> : <main className="page-shell content-page"><p>Loading journal…</p></main>
}

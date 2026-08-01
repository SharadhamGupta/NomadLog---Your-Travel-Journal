import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'

function AuthForm({ mode }) {
  const isRegister = mode === 'register'
  const { user, login, register, getApiError } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', email: '', password: '', name: '', country: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/profile" replace />

  function update(event) { setForm((current) => ({ ...current, [event.target.name]: event.target.value })) }
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true)
    try { await (isRegister ? register(form) : login({ email: form.email, password: form.password })); navigate('/profile') }
    catch (requestError) { setError(getApiError(requestError)) }
    finally { setBusy(false) }
  }

  return <main className="page-shell auth-page">
    <div className="auth-card">
      <p className="eyebrow">{isRegister ? 'Start your archive' : 'Welcome back'}</p>
      <h1>{isRegister ? 'Create your account.' : 'Sign in to NomadLog.'}</h1>
      <form onSubmit={submit} noValidate>
        {isRegister && <>
          <label>Username<input name="username" value={form.username} onChange={update} required autoComplete="username" /></label>
          <label>Name<input name="name" value={form.name} onChange={update} required autoComplete="name" /></label>
          <label>Country<input name="country" value={form.country} onChange={update} autoComplete="country-name" /></label>
        </>}
        <label>Email<input name="email" type="email" value={form.email} onChange={update} required autoComplete="email" /></label>
        <label>Password<input name="password" type="password" value={form.password} onChange={update} required minLength="8" autoComplete={isRegister ? 'new-password' : 'current-password'} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-primary button-wide" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}</button>
      </form>
      <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to NomadLog?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create one'}</Link></p>
    </div>
  </main>
}

export function RegisterPage() { return <AuthForm mode="register" /> }
export function LoginPage() { return <AuthForm mode="login" /> }

export function ProfilePage() {
  const { user, loading, logout, updateProfile, uploadAvatar, getApiError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false); const [avatarFile, setAvatarFile] = useState(null); const [avatarBusy, setAvatarBusy] = useState(false)
  if (loading) return <main className="page-shell content-page"><p>Loading profile…</p></main>
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  const values = form || { name: user.name, bio: user.bio || '', country: user.country || '' }
  function update(event) { setForm((current) => ({ ...(current || values), [event.target.name]: event.target.value })) }
  async function save(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    try { await updateProfile(values); setMessage('Profile updated.'); setForm(null) }
    catch (requestError) { setError(getApiError(requestError)) }
    finally { setBusy(false) }
  }
  async function handleAvatarUpload(event) {
    event.preventDefault(); if (!avatarFile) return
    setAvatarBusy(true); setError('')
    try { const upload = new FormData(); upload.append('avatar', avatarFile); await uploadAvatar(upload); setMessage('Profile photo updated.'); setForm(null); setAvatarFile(null) }
    catch (requestError) { setError(getApiError(requestError)) }
    finally { setAvatarBusy(false) }
  }
  return <main className="page-shell content-page profile-page">
    <p className="eyebrow">Your archive</p>
    <h1>{user.name}.</h1>
    <p className="hero-copy">@{user.username} · {user.country || 'A traveler without borders'}</p>
    {user.journalCount === 0 && <div className="first-journal-card"><div><strong>Your archive is waiting.</strong><p>Create your first journal and give this journey a home.</p></div><Link className="button button-primary" to="/journals/new">Create journal</Link></div>}
    <p className="profile-bio">{user.bio || 'Your profile bio will appear here.'}</p>
    <form className="avatar-form" onSubmit={handleAvatarUpload}><label>Profile photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setAvatarFile(event.target.files?.[0] || null)} /></label><button className="button button-secondary" disabled={!avatarFile || avatarBusy}>{avatarBusy ? 'Uploading…' : 'Upload photo'}</button></form>
    <form className="profile-form" onSubmit={save}>
      <label>Name<input name="name" value={values.name} onChange={update} required /></label>
      <label>Country<input name="country" value={values.country} onChange={update} /></label>
      <label>Bio<textarea name="bio" value={values.bio} onChange={update} rows="3" maxLength="500" /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="form-success" role="status">{message}</p>}
      <button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
    </form>
    <button className="button button-secondary" onClick={async () => { await logout(); navigate('/') }}>Sign out</button>
  </main>
}

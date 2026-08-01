const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const usernamePattern = /^[a-z0-9_]+$/

const text = (value) => typeof value === 'string' ? value.trim() : ''

export function validateRegistration(body = {}) {
  const fields = {}
  const username = text(body.username).toLowerCase()
  const email = text(body.email).toLowerCase()
  const password = typeof body.password === 'string' ? body.password : ''
  const name = text(body.name)
  const country = text(body.country)

  if (!usernamePattern.test(username) || username.length < 3 || username.length > 30) fields.username = 'Use 3–30 lowercase letters, numbers, or underscores.'
  if (!emailPattern.test(email)) fields.email = 'Enter a valid email address.'
  if (password.length < 8 || password.length > 72) fields.password = 'Password must be 8–72 characters.'
  if (!name || name.length > 80) fields.name = 'Name is required and must be at most 80 characters.'
  if (country.length > 80) fields.country = 'Country must be at most 80 characters.'

  return { fields, value: { username, email, password, name, country } }
}

export function validateLogin(body = {}) {
  const email = text(body.email).toLowerCase()
  const password = typeof body.password === 'string' ? body.password : ''
  const fields = {}
  if (!emailPattern.test(email)) fields.email = 'Enter a valid email address.'
  if (!password) fields.password = 'Password is required.'
  return { fields, value: { email, password } }
}

export function validateProfile(body = {}) {
  const fields = {}
  const value = {}
  for (const field of ['name', 'bio', 'country']) {
    if (body[field] !== undefined && typeof body[field] !== 'string') fields[field] = 'Must be text.'
    if (typeof body[field] === 'string') value[field] = body[field].trim()
  }
  if (value.name !== undefined && (!value.name || value.name.length > 80)) fields.name = 'Name is required and must be at most 80 characters.'
  if (value.bio !== undefined && value.bio.length > 500) fields.bio = 'Bio must be at most 500 characters.'
  if (value.country !== undefined && value.country.length > 80) fields.country = 'Country must be at most 80 characters.'
  if (!Object.keys(value).length && !Object.keys(fields).length) fields.body = 'Provide at least one editable profile field.'
  return { fields, value }
}


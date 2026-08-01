const allowedVisibility = new Set(['public', 'private'])
const datePattern = /^\d{4}-\d{2}-\d{2}$/

const clean = (value) => typeof value === 'string' ? value.trim() : ''

export function validateJournalPayload(body = {}, partial = false) {
  const fields = {}
  const value = {}
  const required = ['title', 'story', 'country', 'travelDate']
  const textLimits = { title: 120, description: 300, story: 20000, destination: 120, country: 80, city: 80 }
  for (const [field, max] of Object.entries(textLimits)) {
    if (body[field] !== undefined) {
      value[field] = clean(body[field])
      if (!value[field] || value[field].length > max) fields[field] = `${field} is required and must be at most ${max} characters.`
    } else if (!partial && required.includes(field)) fields[field] = `${field} is required.`
  }
  if (body.travelDate !== undefined && (!datePattern.test(body.travelDate) || Number.isNaN(Date.parse(`${body.travelDate}T00:00:00Z`)))) fields.travelDate = 'Use a valid YYYY-MM-DD date.'
  if (body.travelDate && new Date(`${body.travelDate}T00:00:00Z`) > new Date()) fields.travelDate = 'Travel date cannot be in the future.'
  if (body.visibility !== undefined) {
    if (!allowedVisibility.has(body.visibility)) fields.visibility = 'Visibility must be public or private.'
    else value.visibility = body.visibility
  } else if (!partial) value.visibility = 'public'
  if (body.tags !== undefined) {
    if (!Array.isArray(body.tags) || body.tags.length > 10) fields.tags = 'Provide up to 10 tags.'
    else {
      value.tags = [...new Set(body.tags.map(clean).filter(Boolean).map((tag) => tag.toLowerCase().replace(/\s+/g, '-')))]
      if (value.tags.some((tag) => tag.length > 30)) fields.tags = 'Each tag must be at most 30 characters.'
    }
  }
  return { fields, value }
}

export function parseAltTexts(value, count) {
  if (value === undefined) return Array.from({ length: count }, () => '')
  try {
    const parsed = JSON.parse(value)
    if (!Array.isArray(parsed) || parsed.length !== count || parsed.some((item) => typeof item !== 'string' || item.length > 200)) return null
    return parsed.map((item) => item.trim())
  } catch { return null }
}


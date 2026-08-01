export function validateComment(body = {}) {
  const text = typeof body.text === 'string' ? body.text.trim() : ''
  const fields = {}
  if (!text || text.length > 1000) fields.text = 'Comment must be between 1 and 1,000 characters.'
  return { fields, value: { text } }
}


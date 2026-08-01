import test from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'

test('health endpoint returns the service status', async () => {
  const app = createApp({
    env: { clientOrigin: 'http://localhost:5173', nodeEnv: 'test' },
  })
  const server = app.listen(0)
  const { port } = server.address()

  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/health`)
    assert.equal(response.status, 200)
    assert.match(response.headers.get('x-request-id'), /^[0-9a-f-]{36}$/)
    assert.deepEqual(await response.json(), {
      data: { status: 'ok', service: 'nomadlog-api', environment: 'test', database: 'unavailable' },
    })
  } finally {
    server.close()
  }
})

test('unknown endpoints use the API error envelope', async () => {
  const app = createApp({ env: { clientOrigin: 'http://localhost:5173', nodeEnv: 'test' } })
  const server = app.listen(0)
  const { port } = server.address()

  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/missing`)
    assert.equal(response.status, 404)
    assert.equal((await response.json()).error.code, 'NOT_FOUND')
  } finally {
    server.close()
  }
})

test('registration validates input before touching the database', async () => {
  const app = createApp({ env: { clientOrigin: 'http://localhost:5173', nodeEnv: 'test', jwtSecret: 'test-secret', cookieName: 'test_session' } })
  const server = app.listen(0)
  const { port } = server.address()

  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'x', email: 'invalid', password: 'short', name: '' }),
    })
    const payload = await response.json()
    assert.equal(response.status, 400)
    assert.equal(payload.error.code, 'VALIDATION_ERROR')
    assert.ok(payload.error.fields.username)
    assert.ok(payload.error.fields.email)
    assert.ok(payload.error.fields.password)
  } finally {
    server.close()
  }
})

test('protected profile endpoint rejects missing sessions', async () => {
  const app = createApp({ env: { clientOrigin: 'http://localhost:5173', nodeEnv: 'test', jwtSecret: 'test-secret', cookieName: 'test_session' } })
  const server = app.listen(0)
  const { port } = server.address()

  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/users/me`)
    assert.equal(response.status, 401)
    assert.equal((await response.json()).error.code, 'UNAUTHENTICATED')
  } finally {
    server.close()
  }
})

test('journal creation requires authentication', async () => {
  const app = createApp({ env: { clientOrigin: 'http://localhost:5173', nodeEnv: 'test', jwtSecret: 'test-secret', cookieName: 'test_session' } })
  const server = app.listen(0)
  const { port } = server.address()

  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/journals`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({}),
    })
    assert.equal(response.status, 401)
    assert.equal((await response.json()).error.code, 'UNAUTHENTICATED')
  } finally { server.close() }
})

test('discovery rejects invalid pagination and sort values', async () => {
  const app = createApp({ env: { clientOrigin: 'http://localhost:5173', nodeEnv: 'test', jwtSecret: 'test-secret', cookieName: 'test_session' } })
  const server = app.listen(0)
  const { port } = server.address()
  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/journals?page=0&sort=random`)
    const payload = await response.json()
    assert.equal(response.status, 400)
    assert.equal(payload.error.code, 'VALIDATION_ERROR')
    assert.ok(payload.error.fields.page)
    assert.ok(payload.error.fields.sort)
  } finally { server.close() }
})

test('social mutations require authentication', async () => {
  const app = createApp({ env: { clientOrigin: 'http://localhost:5173', nodeEnv: 'test', jwtSecret: 'test-secret', cookieName: 'test_session' } })
  const server = app.listen(0)
  const { port } = server.address()
  try {
    const like = await fetch(`http://127.0.0.1:${port}/api/v1/journals/507f1f77bcf86cd799439011/likes`, { method: 'POST' })
    const comment = await fetch(`http://127.0.0.1:${port}/api/v1/journals/507f1f77bcf86cd799439011/comments`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: 'hello' }) })
    assert.equal(like.status, 401)
    assert.equal(comment.status, 401)
  } finally { server.close() }
})

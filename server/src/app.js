import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { createAuthMiddleware, createOptionalAuthMiddleware } from './middleware/auth.js'
import { createAuthRouter } from './routes/auth.js'
import { createUserRouter } from './routes/users.js'
import { createJournalRouter } from './routes/journals.js'
import { createSocialRouter } from './routes/social.js'
import { isDatabaseReady } from './db.js'
import rateLimit from 'express-rate-limit'
import { Journal } from './models/Journal.js'
import { requestContext } from './middleware/requestContext.js'

export function createApp({ env }) {
  const app = express()

  app.disable('x-powered-by')
  app.use(requestContext)
  app.use(helmet())
  const allowedOrigins = [
    env.clientOrigin,
    'https://nomad-log-your-travel-journal-8s0f6urf0.vercel.app',
  ].filter(Boolean).flatMap((o) => o.split(',')).map((o) => o.trim().replace(/\/$/, ''))

  app.use(cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true)
      const cleanOrigin = origin.replace(/\/$/, '')
      if (allowedOrigins.includes(cleanOrigin) || allowedOrigins.includes('*') || cleanOrigin.endsWith('.vercel.app') || env.nodeEnv !== 'production') {
        return callback(null, true)
      }
      return callback(null, false)
    },
    credentials: true,
  }))
  app.use(express.json({ limit: '1mb' }))

  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts. Try again later.' } } })
  const mutationLimiter = rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again shortly.' } } })
  app.use('/api/v1/auth', authLimiter)
  app.use('/api/v1', mutationLimiter)

  const requireAuth = createAuthMiddleware({ env })
  const optionalAuth = createOptionalAuthMiddleware({ env })
  const auth = createAuthRouter({ env })
  app.post('/api/v1/auth/register', auth.register)
  app.post('/api/v1/auth/login', auth.login)
  app.post('/api/v1/auth/logout', auth.logout)
  app.get('/api/v1/auth/me', requireAuth, async (request, response, next) => {
    try {
      const journalCount = await Journal.countDocuments({ authorId: request.user._id })
      response.json({ data: { ...request.user.toPublicJSON(), journalCount } })
    } catch (error) { next(error) }
  })
  app.use('/api/v1/users', createUserRouter({ requireAuth, env }))
  app.use('/api/v1/journals', createJournalRouter({ requireAuth, optionalAuth, env }))
  app.use('/api/v1', createSocialRouter({ requireAuth, optionalAuth }))

  app.get('/api/v1/health', (_request, response) => {
    response.status(200).json({ data: { status: 'ok', service: 'nomadlog-api', environment: env.nodeEnv, database: isDatabaseReady() ? 'connected' : 'unavailable' } })
  })

  app.get('/api/v1/health/ready', (_request, response) => {
    const ready = isDatabaseReady()
    response.status(ready ? 200 : 503).json({ data: { status: ready ? 'ready' : 'not_ready', database: ready ? 'connected' : 'unavailable' } })
  })

  app.use((_request, response) => {
    response.status(404).json({
      error: { code: 'NOT_FOUND', message: 'The requested endpoint does not exist.' },
    })
  })

  app.use((error, _request, response, _next) => {
    console.error(JSON.stringify({ event: 'unhandled_error', requestId: _request.id, name: error.name, message: error.message, stack: env.nodeEnv === 'production' ? undefined : error.stack }))
    response.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' } })
  })

  return app
}

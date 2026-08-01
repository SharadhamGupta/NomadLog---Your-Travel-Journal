import jwt from 'jsonwebtoken'
import { parse } from 'cookie'
import { User } from '../models/User.js'

export function createAuthMiddleware({ env }) {
  return async function requireAuth(request, response, next) {
    try {
      const cookies = parse(request.headers.cookie || '')
      const token = cookies[env.cookieName]
      if (!token) {
        return response.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in is required.' } })
      }

      const payload = jwt.verify(token, env.jwtSecret)
      const user = await User.findById(payload.sub)
      if (!user) {
        return response.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Your session is no longer valid.' } })
      }

      request.user = user
      return next()
    } catch (error) {
      if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
        return response.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Your session has expired.' } })
      }
      return next(error)
    }
  }
}

export function createOptionalAuthMiddleware({ env }) {
  return async function optionalAuth(request, response, next) {
    try {
      const cookies = parse(request.headers.cookie || '')
      const token = cookies[env.cookieName]
      if (token) {
        const payload = jwt.verify(token, env.jwtSecret)
        request.user = await User.findById(payload.sub) || undefined
      }
    } catch { request.user = undefined }
    return next()
  }
}

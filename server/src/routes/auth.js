import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { serialize } from 'cookie'
import { User } from '../models/User.js'
import { validateLogin, validateRegistration } from '../validators/auth.js'

function errorResponse(response, status, code, message, fields) {
  const error = { code, message }
  if (fields) error.fields = fields
  return response.status(status).json({ error })
}

function setSession(response, user, env) {
  const token = jwt.sign({}, env.jwtSecret, { subject: user._id.toString(), expiresIn: env.jwtExpiresIn })
  response.setHeader('Set-Cookie', serialize(env.cookieName, token, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    path: '/',
    maxAge: 60 * 60 * 2,
  }))
}

export function createAuthRouter({ env }) {
  const register = async (request, response, next) => {
    try {
      const { fields, value } = validateRegistration(request.body)
      if (Object.keys(fields).length) return errorResponse(response, 400, 'VALIDATION_ERROR', 'One or more fields are invalid.', fields)
      const existing = await User.findOne({ $or: [{ email: value.email }, { username: value.username }] }).select('+passwordHash')
      if (existing?.email === value.email) return errorResponse(response, 409, 'EMAIL_IN_USE', 'That email is already registered.')
      if (existing?.username === value.username) return errorResponse(response, 409, 'USERNAME_IN_USE', 'That username is already taken.')
      const passwordHash = await bcrypt.hash(value.password, 12)
      const user = await User.create({ ...value, passwordHash })
      setSession(response, user, env)
      return response.status(201).json({ data: user.toPublicJSON() })
    } catch (error) {
      if (error.code === 11000) return errorResponse(response, 409, 'ACCOUNT_CONFLICT', 'That account information is already in use.')
      return next(error)
    }
  }

  const login = async (request, response, next) => {
    try {
      const { fields, value } = validateLogin(request.body)
      if (Object.keys(fields).length) return errorResponse(response, 400, 'VALIDATION_ERROR', 'One or more fields are invalid.', fields)
      const user = await User.findOne({ email: value.email }).select('+passwordHash')
      const valid = user && await bcrypt.compare(value.password, user.passwordHash)
      if (!valid) return errorResponse(response, 401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')
      setSession(response, user, env)
      return response.status(200).json({ data: user.toPublicJSON() })
    } catch (error) {
      if (error.code === 11000) return errorResponse(response, 409, 'ACCOUNT_CONFLICT', 'That account information is already in use.')
      return next(error)
    }
  }

  return {
    register,
    login,
    logout: (request, response) => {
      response.setHeader('Set-Cookie', serialize(env.cookieName, '', { httpOnly: true, secure: env.nodeEnv === 'production', sameSite: env.nodeEnv === 'production' ? 'none' : 'lax', path: '/', maxAge: 0 }))
      response.status(204).end()
    },
  }
}

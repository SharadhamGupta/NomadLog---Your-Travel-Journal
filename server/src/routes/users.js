import express from 'express'
import multer from 'multer'
import { v2 as cloudinary } from 'cloudinary'
import { User } from '../models/User.js'
import { Journal } from '../models/Journal.js'
import { validateProfile } from '../validators/auth.js'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => callback(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)),
})

function uploadToCloudinary(file, options) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => error ? reject(error) : resolve(result))
    stream.end(file.buffer)
  })
}

export function createUserRouter({ requireAuth, env }) {
  const router = express.Router()

  router.get('/me', requireAuth, async (request, response, next) => {
    try {
      const journalCount = await Journal.countDocuments({ authorId: request.user._id })
      response.json({ data: { ...request.user.toPublicJSON(), journalCount } })
    } catch (error) { next(error) }
  })

  router.patch('/me', requireAuth, async (request, response, next) => {
    try {
      const { fields, value } = validateProfile(request.body)
      if (Object.keys(fields).length) return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'One or more fields are invalid.', fields } })
      const user = await User.findByIdAndUpdate(request.user._id, { $set: value }, { new: true, runValidators: true })
      response.json({ data: user.toPublicJSON() })
    } catch (error) { next(error) }
  })

  router.get('/:username', async (request, response, next) => {
    try {
      const username = request.params.username.toLowerCase()
      const user = await User.findOne({ username })
      if (!user) return response.status(404).json({ error: { code: 'USER_NOT_FOUND', message: 'User not found.' } })
      const page = Math.max(1, Number.parseInt(request.query.page || '1', 10))
      const limit = Math.min(50, Math.max(1, Number.parseInt(request.query.limit || '10', 10)))
      const [journals, total] = await Promise.all([
        Journal.find({ authorId: user._id, visibility: 'public' }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
        Journal.countDocuments({ authorId: user._id, visibility: 'public' }),
      ])
      response.json({ data: { id: user._id.toString(), username: user.username, name: user.name, bio: user.bio, country: user.country, avatar: user.avatar, journalCount: total, journals: journals.map((journal) => ({ id: journal._id.toString(), title: journal.title, description: journal.description, destination: journal.destination, country: journal.country, travelDate: journal.travelDate, coverImage: journal.coverImage, likeCount: journal.likeCount, commentCount: journal.commentCount, createdAt: journal.createdAt })) }, pagination: { page, limit, total, hasNextPage: page * limit < total } })
    } catch (error) { next(error) }
  })

  router.post('/me/avatar', requireAuth, upload.single('avatar'), async (request, response, next) => {
    try {
      if (!request.file) return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Upload one JPEG, PNG, or WebP avatar under 5 MB.' } })
      if (!env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
        return response.status(503).json({ error: { code: 'MEDIA_NOT_CONFIGURED', message: 'Avatar storage is not configured yet.' } })
      }
      cloudinary.config({ cloud_name: env.cloudinary.cloudName, api_key: env.cloudinary.apiKey, api_secret: env.cloudinary.apiSecret })
      const result = await uploadToCloudinary(request.file, { folder: 'nomadlog/avatars', resource_type: 'image' })
      const user = await User.findByIdAndUpdate(request.user._id, { avatar: { url: result.secure_url, publicId: result.public_id, altText: `${request.user.name}'s profile photo` } }, { new: true })
      response.status(201).json({ data: user.toPublicJSON() })
    } catch (error) { next(error) }
  })

  return router
}

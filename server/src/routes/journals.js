import express from 'express'
import multer from 'multer'
import { Image } from '../models/Image.js'
import { Journal } from '../models/Journal.js'
import { Like } from '../models/Like.js'
import { Bookmark } from '../models/Bookmark.js'
import { deleteImage, uploadImage } from '../services/media.js'
import { deleteJournalAndRelations } from '../services/journalDeletion.js'
import { parseAltTexts, validateJournalPayload } from '../validators/journal.js'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 20 },
  fileFilter: (_request, file, callback) => callback(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)),
})

function notFound(response) { return response.status(404).json({ error: { code: 'JOURNAL_NOT_FOUND', message: 'Journal not found.' } }) }
function canRead(journal, user) { return journal.visibility === 'public' || (user && journal.authorId.toString() === user._id.toString()) }

function authorSummary(journal) {
  const author = journal.authorId
  return author ? { id: author._id.toString(), username: author.username, name: author.name, avatar: author.avatar } : null
}

async function serializeJournal(journal, viewer, detail = false) {
  const images = detail ? await Image.find({ journalId: journal._id }).sort({ position: 1 }).lean() : []
  return {
    id: journal._id.toString(), title: journal.title, description: journal.description, ...(detail ? { story: journal.story, images: images.map(({ _id, journalId, publicId, createdAt, updatedAt, ...image }) => ({ id: _id.toString(), ...image })) } : {}),
    destination: journal.destination, country: journal.country, city: journal.city, travelDate: journal.travelDate,
    visibility: journal.visibility, tags: journal.tags, coverImage: journal.coverImage, imageCount: journal.imageCount,
    likeCount: journal.likeCount, commentCount: journal.commentCount, author: authorSummary(journal),
    viewerHasLiked: Boolean(viewer && await Like.exists({ userId: viewer._id, journalId: journal._id })), viewerHasSaved: Boolean(viewer && await Bookmark.exists({ userId: viewer._id, journalId: journal._id })), createdAt: journal.createdAt, updatedAt: journal.updatedAt,
  }
}

export function createJournalRouter({ requireAuth, optionalAuth, env }) {
  const router = express.Router()

  router.get('/', optionalAuth, async (request, response, next) => {
    try {
      const page = Number.parseInt(request.query.page || '1', 10)
      const limit = Number.parseInt(request.query.limit || '10', 10)
      const validSorts = new Set(['newest', 'oldest', 'mostLiked', 'mostCommented'])
      const queryFields = {}
      if (!Number.isInteger(page) || page < 1) queryFields.page = 'Page must be a positive integer.'
      if (!Number.isInteger(limit) || limit < 1 || limit > 50) queryFields.limit = 'Limit must be between 1 and 50.'
      if (request.query.sort && !validSorts.has(request.query.sort)) queryFields.sort = 'Sort must be newest, oldest, mostLiked, or mostCommented.'
      if (request.query.fromDate && !/^\d{4}-\d{2}-\d{2}$/.test(request.query.fromDate)) queryFields.fromDate = 'Use YYYY-MM-DD.'
      if (request.query.toDate && !/^\d{4}-\d{2}-\d{2}$/.test(request.query.toDate)) queryFields.toDate = 'Use YYYY-MM-DD.'
      if (request.query.fromDate && request.query.toDate && request.query.fromDate > request.query.toDate) queryFields.dateRange = 'fromDate cannot be after toDate.'
      if (Object.keys(queryFields).length) return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'One or more query parameters are invalid.', fields: queryFields } })
      const mine = request.query.mine === 'true'
      if (mine && !request.user) return response.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in is required.' } })
      const filter = mine ? { authorId: request.user._id } : { visibility: 'public' }
      if (request.query.country) filter.country = String(request.query.country).trim()
      if (request.query.tag) filter.tags = String(request.query.tag).trim().toLowerCase()
      if (request.query.fromDate || request.query.toDate) filter.travelDate = {}
      if (request.query.fromDate) filter.travelDate.$gte = request.query.fromDate
      if (request.query.toDate) filter.travelDate.$lte = request.query.toDate
      if (request.query.q) filter.$text = { $search: String(request.query.q).slice(0, 100) }
      const sort = request.query.sort === 'oldest' ? { createdAt: 1 } : request.query.sort === 'mostLiked' ? { likeCount: -1, createdAt: -1 } : request.query.sort === 'mostCommented' ? { commentCount: -1, createdAt: -1 } : { createdAt: -1 }
      const [journals, total] = await Promise.all([Journal.find(filter).populate('authorId').sort(sort).skip((page - 1) * limit).limit(limit), Journal.countDocuments(filter)])
      response.json({ data: await Promise.all(journals.map((journal) => serializeJournal(journal, request.user))), pagination: { page, limit, total, hasNextPage: page * limit < total } })
    } catch (error) { next(error) }
  })

  router.post('/', requireAuth, async (request, response, next) => {
    try {
      const { fields, value } = validateJournalPayload(request.body)
      if (Object.keys(fields).length) return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'One or more fields are invalid.', fields } })
      const journal = await Journal.create({ ...value, authorId: request.user._id })
      await journal.populate('authorId')
      response.status(201).json({ data: await serializeJournal(journal, request.user, true) })
    } catch (error) { next(error) }
  })

  router.get('/:journalId', optionalAuth, async (request, response, next) => {
    try {
      const journal = await Journal.findById(request.params.journalId).populate('authorId')
      if (!journal || !canRead(journal, request.user)) return notFound(response)
      response.json({ data: await serializeJournal(journal, request.user, true) })
    } catch (error) { next(error) }
  })

  router.patch('/:journalId', requireAuth, async (request, response, next) => {
    try {
      const journal = await Journal.findOne({ _id: request.params.journalId, authorId: request.user._id })
      if (!journal) return notFound(response)
      const { fields, value } = validateJournalPayload(request.body, true)
      if (Object.keys(fields).length) return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'One or more fields are invalid.', fields } })
      Object.assign(journal, value); await journal.save(); await journal.populate('authorId')
      response.json({ data: await serializeJournal(journal, request.user, true) })
    } catch (error) { next(error) }
  })

  router.delete('/:journalId', requireAuth, async (request, response, next) => {
    try {
      const journal = await Journal.findOne({ _id: request.params.journalId, authorId: request.user._id })
      if (!journal) return notFound(response)
      const cleanup = await deleteJournalAndRelations(journal)
      if (cleanup.cleanupFailures.length) console.warn(JSON.stringify({ event: 'journal_media_cleanup_failed', journalId: journal._id.toString(), failures: cleanup.cleanupFailures }))
      response.status(204).end()
    } catch (error) { next(error) }
  })

  router.post('/:journalId/images', requireAuth, upload.array('images', 20), async (request, response, next) => {
    try {
      const journal = await Journal.findOne({ _id: request.params.journalId, authorId: request.user._id })
      if (!journal) return notFound(response)
      const files = request.files || []
      if (!files.length || journal.imageCount + files.length > 20) return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Upload at least one image and keep the gallery at 20 images or fewer.' } })
      if (!env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) return response.status(503).json({ error: { code: 'MEDIA_NOT_CONFIGURED', message: 'Image storage is not configured yet.' } })
      const altTexts = parseAltTexts(request.body.altTexts, files.length)
      if (!altTexts) return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'altTexts must be a JSON array matching the uploaded images.' } })
      const results = await Promise.all(files.map((file) => uploadImage(file, `nomadlog/journals/${journal._id}`)))
      const start = journal.imageCount
      const images = await Image.insertMany(results.map((result, index) => ({ journalId: journal._id, url: result.secure_url, publicId: result.public_id, altText: altTexts[index], width: result.width, height: result.height, format: result.format, bytes: result.bytes, position: start + index })))
      journal.imageCount += images.length
      if (!journal.coverImage) journal.coverImage = { id: images[0]._id.toString(), url: images[0].url, altText: images[0].altText }
      await journal.save()
      response.status(201).json({ data: { images: images.map(({ _id, url, altText, width, height, format, bytes, position }) => ({ id: _id.toString(), url, altText, width, height, format, bytes, position })), coverImage: journal.coverImage, imageCount: journal.imageCount } })
    } catch (error) { next(error) }
  })

  router.patch('/:journalId/images/:imageId', requireAuth, async (request, response, next) => {
    try {
      const journal = await Journal.findOne({ _id: request.params.journalId, authorId: request.user._id })
      const image = await Image.findOne({ _id: request.params.imageId, journalId: request.params.journalId })
      if (!journal || !image) return notFound(response)
      if (request.body.altText !== undefined) {
        if (typeof request.body.altText !== 'string' || request.body.altText.trim().length > 200) return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Alt text must be at most 200 characters.' } })
        image.altText = request.body.altText.trim()
      }
      if (request.body.position !== undefined) {
        const position = Number(request.body.position)
        if (!Number.isInteger(position) || position < 0 || position >= journal.imageCount) return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Position is outside the gallery.' } })
        const images = await Image.find({ journalId: journal._id }).sort({ position: 1 })
        const currentIndex = images.findIndex((item) => item._id.toString() === image._id.toString())
        const [moved] = images.splice(currentIndex, 1); images.splice(position, 0, moved)
        await Promise.all(images.map((item, index) => Image.updateOne({ _id: item._id }, { position: index })))
        image.position = position
      }
      await image.save()
      response.json({ data: { id: image._id.toString(), url: image.url, altText: image.altText, width: image.width, height: image.height, format: image.format, bytes: image.bytes, position: image.position } })
    } catch (error) { next(error) }
  })

  router.delete('/:journalId/images/:imageId', requireAuth, async (request, response, next) => {
    try {
      const journal = await Journal.findOne({ _id: request.params.journalId, authorId: request.user._id })
      const image = await Image.findOne({ _id: request.params.imageId, journalId: request.params.journalId })
      if (!journal || !image) return notFound(response)
      try { await deleteImage(image.publicId) } catch (error) { console.warn(`Media cleanup failed: ${error.message}`) }
      await image.deleteOne(); const remaining = await Image.find({ journalId: journal._id }).sort({ position: 1 })
      await Promise.all(remaining.map((item, index) => Image.updateOne({ _id: item._id }, { position: index })))
      journal.imageCount = remaining.length; journal.coverImage = remaining[0] ? { id: remaining[0]._id.toString(), url: remaining[0].url, altText: remaining[0].altText } : null; await journal.save()
      response.status(204).end()
    } catch (error) { next(error) }
  })

  return router
}

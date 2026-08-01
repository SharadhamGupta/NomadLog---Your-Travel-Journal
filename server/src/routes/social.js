import express from 'express'
import { Comment } from '../models/Comment.js'
import { Journal } from '../models/Journal.js'
import { Like } from '../models/Like.js'
import { Bookmark } from '../models/Bookmark.js'
import { validateComment } from '../validators/social.js'

function publicOrOwner(journal, user) { return journal && (journal.visibility === 'public' || journal.authorId.toString() === user?._id?.toString()) }
function missing(response, code, message) { return response.status(404).json({ error: { code, message } }) }
function commentJSON(comment) {
  const author = comment.userId
  return { id: comment._id.toString(), text: comment.text, author: { id: author._id.toString(), username: author.username, name: author.name, avatar: author.avatar }, createdAt: comment.createdAt, updatedAt: comment.updatedAt }
}

export function createSocialRouter({ requireAuth, optionalAuth }) {
  const router = express.Router()

  router.get('/journals/:journalId/comments', optionalAuth, async (request, response, next) => {
    try {
      const journal = await Journal.findById(request.params.journalId)
      if (!publicOrOwner(journal, request.user)) return missing(response, 'JOURNAL_NOT_FOUND', 'Journal not found.')
      const page = Math.max(1, Number.parseInt(request.query.page || '1', 10)); const limit = Math.min(50, Math.max(1, Number.parseInt(request.query.limit || '10', 10)))
      const filter = { journalId: journal._id }
      const [comments, total] = await Promise.all([Comment.find(filter).populate('userId').sort({ createdAt: 1 }).skip((page - 1) * limit).limit(limit), Comment.countDocuments(filter)])
      response.json({ data: comments.map(commentJSON), pagination: { page, limit, total, hasNextPage: page * limit < total } })
    } catch (error) { next(error) }
  })

  router.post('/journals/:journalId/likes', requireAuth, async (request, response, next) => {
    try {
      const journal = await Journal.findById(request.params.journalId)
      if (!journal || journal.visibility !== 'public') return missing(response, 'JOURNAL_NOT_FOUND', 'Journal not found.')
      try { await Like.create({ userId: request.user._id, journalId: journal._id }) } catch (error) {
        if (error.code === 11000) return response.status(409).json({ error: { code: 'ALREADY_LIKED', message: 'You already liked this journal.' } })
        throw error
      }
      const updated = await Journal.findByIdAndUpdate(journal._id, { $inc: { likeCount: 1 } }, { new: true })
      response.status(201).json({ data: { journalId: journal._id.toString(), viewerHasLiked: true, likeCount: updated.likeCount } })
    } catch (error) { next(error) }
  })

  router.delete('/journals/:journalId/likes', requireAuth, async (request, response, next) => {
    try {
      const journal = await Journal.findById(request.params.journalId)
      if (!journal || journal.visibility !== 'public') return missing(response, 'JOURNAL_NOT_FOUND', 'Journal not found.')
      const removed = await Like.deleteOne({ userId: request.user._id, journalId: journal._id })
      const updated = removed.deletedCount ? await Journal.findOneAndUpdate({ _id: journal._id, likeCount: { $gt: 0 } }, { $inc: { likeCount: -1 } }, { new: true }) : journal
      response.json({ data: { journalId: journal._id.toString(), viewerHasLiked: false, likeCount: updated.likeCount } })
    } catch (error) { next(error) }
  })

  router.post('/journals/:journalId/bookmark', requireAuth, async (request, response, next) => {
    try {
      const journal = await Journal.findById(request.params.journalId)
      if (!journal || journal.visibility !== 'public') return missing(response, 'JOURNAL_NOT_FOUND', 'Journal not found.')
      try { await Bookmark.create({ userId: request.user._id, journalId: journal._id }) } catch (error) {
        if (error.code === 11000) return response.status(409).json({ error: { code: 'ALREADY_SAVED', message: 'This journal is already saved.' } })
        throw error
      }
      response.status(201).json({ data: { journalId: journal._id.toString(), viewerHasSaved: true } })
    } catch (error) { next(error) }
  })

  router.delete('/journals/:journalId/bookmark', requireAuth, async (request, response, next) => {
    try {
      await Bookmark.deleteOne({ userId: request.user._id, journalId: request.params.journalId })
      response.json({ data: { journalId: request.params.journalId, viewerHasSaved: false } })
    } catch (error) { next(error) }
  })

  router.get('/users/me/bookmarks', requireAuth, async (request, response, next) => {
    try {
      const page = Math.max(1, Number.parseInt(request.query.page || '1', 10)); const limit = Math.min(50, Math.max(1, Number.parseInt(request.query.limit || '10', 10)))
      const [bookmarks, total] = await Promise.all([Bookmark.find({ userId: request.user._id }).populate({ path: 'journalId', populate: { path: 'authorId' } }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), Bookmark.countDocuments({ userId: request.user._id })])
      const data = bookmarks.filter((bookmark) => bookmark.journalId?.visibility === 'public').map((bookmark) => { const journal = bookmark.journalId; return { id: journal._id.toString(), title: journal.title, description: journal.description, destination: journal.destination, country: journal.country, travelDate: journal.travelDate, coverImage: journal.coverImage, likeCount: journal.likeCount, commentCount: journal.commentCount, author: journal.authorId ? { id: journal.authorId._id.toString(), username: journal.authorId.username, name: journal.authorId.name } : null, savedAt: bookmark.createdAt } })
      response.json({ data, pagination: { page, limit, total, hasNextPage: page * limit < total } })
    } catch (error) { next(error) }
  })

  router.post('/journals/:journalId/comments', requireAuth, async (request, response, next) => {
    try {
      const journal = await Journal.findById(request.params.journalId)
      if (!journal || journal.visibility !== 'public') return missing(response, 'JOURNAL_NOT_FOUND', 'Journal not found.')
      const { fields, value } = validateComment(request.body)
      if (Object.keys(fields).length) return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'One or more fields are invalid.', fields } })
      const comment = await Comment.create({ ...value, journalId: journal._id, userId: request.user._id })
      await Journal.updateOne({ _id: journal._id }, { $inc: { commentCount: 1 } }); await comment.populate('userId')
      response.status(201).json({ data: commentJSON(comment) })
    } catch (error) { next(error) }
  })

  router.patch('/comments/:commentId', requireAuth, async (request, response, next) => {
    try {
      const comment = await Comment.findOne({ _id: request.params.commentId, userId: request.user._id }).populate('userId')
      if (!comment) return missing(response, 'COMMENT_NOT_FOUND', 'Comment not found.')
      const { fields, value } = validateComment(request.body)
      if (Object.keys(fields).length) return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'One or more fields are invalid.', fields } })
      comment.text = value.text; await comment.save()
      response.json({ data: commentJSON(comment) })
    } catch (error) { next(error) }
  })

  router.delete('/comments/:commentId', requireAuth, async (request, response, next) => {
    try {
      const comment = await Comment.findOne({ _id: request.params.commentId, userId: request.user._id })
      if (!comment) return missing(response, 'COMMENT_NOT_FOUND', 'Comment not found.')
      await comment.deleteOne(); await Journal.updateOne({ _id: comment.journalId, commentCount: { $gt: 0 } }, { $inc: { commentCount: -1 } })
      response.status(204).end()
    } catch (error) { next(error) }
  })

  return router
}

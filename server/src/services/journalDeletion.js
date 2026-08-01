import { Comment } from '../models/Comment.js'
import { Image } from '../models/Image.js'
import { Like } from '../models/Like.js'
import { Bookmark } from '../models/Bookmark.js'
import { deleteImage } from './media.js'

/**
 * Removes a journal's database graph and attempts to remove its external media.
 * Database cleanup is deterministic; a media failure is returned for retry/logging
 * instead of preventing the user's journal from disappearing from the application.
 */
export async function deleteJournalAndRelations(journal) {
  const images = await Image.find({ journalId: journal._id }).select('publicId').lean()
  const cleanupFailures = []

  for (const image of images) {
    try {
      await deleteImage(image.publicId)
    } catch (error) {
      cleanupFailures.push({ publicId: image.publicId, message: error.message })
    }
  }

  await Promise.all([
    Image.deleteMany({ journalId: journal._id }),
    Like.deleteMany({ journalId: journal._id }),
    Bookmark.deleteMany({ journalId: journal._id }),
    Comment.deleteMany({ journalId: journal._id }),
    journal.deleteOne(),
  ])

  return { deletedImages: images.length, cleanupFailures }
}

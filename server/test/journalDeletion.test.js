import dotenv from 'dotenv'
import test from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { Comment } from '../src/models/Comment.js'
import { Image } from '../src/models/Image.js'
import { Journal } from '../src/models/Journal.js'
import { Like } from '../src/models/Like.js'
import { User } from '../src/models/User.js'
import { deleteJournalAndRelations } from '../src/services/journalDeletion.js'

dotenv.config({ path: new URL('../.env', import.meta.url) })

const integration = Boolean(process.env.MONGODB_TEST_URI) && process.env.SKIP_DB_INTEGRATION !== 'true'

test('journal deletion removes database relations', { skip: !integration }, async () => {
  await mongoose.connect(process.env.MONGODB_TEST_URI)
  const user = await User.create({ username: `cleanup_${Date.now()}`, email: `cleanup_${Date.now()}@example.com`, passwordHash: 'test-hash', name: 'Cleanup Test' })
  const journal = await Journal.create({ authorId: user._id, title: 'Cleanup test', story: 'Test story', country: 'India', travelDate: '2026-01-01' })
  await Image.create({ journalId: journal._id, url: 'https://example.com/image.jpg', publicId: 'missing-for-test', position: 0 })
  await Like.create({ journalId: journal._id, userId: user._id })
  await Comment.create({ journalId: journal._id, userId: user._id, text: 'Test comment' })

  await deleteJournalAndRelations(journal)

  assert.equal(await Journal.exists({ _id: journal._id }), null)
  assert.equal(await Image.countDocuments({ journalId: journal._id }), 0)
  assert.equal(await Like.countDocuments({ journalId: journal._id }), 0)
  assert.equal(await Comment.countDocuments({ journalId: journal._id }), 0)
  await User.deleteOne({ _id: user._id })
  await mongoose.disconnect()
})

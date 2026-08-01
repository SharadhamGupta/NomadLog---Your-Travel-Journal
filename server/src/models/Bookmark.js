import mongoose from 'mongoose'

const bookmarkSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  journalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Journal', required: true },
}, { timestamps: true, versionKey: false })

bookmarkSchema.index({ userId: 1, journalId: 1 }, { unique: true })
bookmarkSchema.index({ userId: 1, createdAt: -1 })

export const Bookmark = mongoose.model('Bookmark', bookmarkSchema)


import mongoose from 'mongoose'

const likeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  journalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Journal', required: true },
}, { timestamps: { createdAt: true, updatedAt: false }, versionKey: false })

likeSchema.index({ userId: 1, journalId: 1 }, { unique: true })
likeSchema.index({ journalId: 1, createdAt: -1 })

export const Like = mongoose.model('Like', likeSchema)


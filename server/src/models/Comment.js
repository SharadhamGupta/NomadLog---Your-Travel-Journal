import mongoose from 'mongoose'

const commentSchema = new mongoose.Schema({
  journalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Journal', required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, trim: true, maxlength: 1000 },
}, { timestamps: true, versionKey: false })

commentSchema.index({ journalId: 1, createdAt: 1 })
commentSchema.index({ userId: 1, createdAt: 1 })

export const Comment = mongoose.model('Comment', commentSchema)


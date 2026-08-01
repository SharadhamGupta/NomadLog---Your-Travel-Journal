import mongoose from 'mongoose'

const coverImageSchema = new mongoose.Schema({
  id: String,
  url: String,
  altText: String,
}, { _id: false })

const journalSchema = new mongoose.Schema({
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 300, default: '' },
  story: { type: String, required: true, trim: true, maxlength: 20000 },
  destination: { type: String, trim: true, maxlength: 120, default: '' },
  country: { type: String, required: true, trim: true, maxlength: 80 },
  city: { type: String, trim: true, maxlength: 80, default: '' },
  travelDate: { type: String, required: true },
  visibility: { type: String, enum: ['public', 'private'], default: 'public', index: true },
  tags: { type: [String], default: [] },
  coverImage: { type: coverImageSchema, default: null },
  imageCount: { type: Number, default: 0, min: 0 },
  likeCount: { type: Number, default: 0, min: 0 },
  commentCount: { type: Number, default: 0, min: 0 },
}, { timestamps: true, versionKey: false })

journalSchema.index({ visibility: 1, createdAt: -1 })
journalSchema.index({ authorId: 1, createdAt: -1 })
journalSchema.index({ title: 'text', story: 'text', destination: 'text', country: 'text', city: 'text', tags: 'text' })

export const Journal = mongoose.model('Journal', journalSchema)


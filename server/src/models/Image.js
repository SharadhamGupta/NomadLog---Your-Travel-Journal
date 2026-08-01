import mongoose from 'mongoose'

const imageSchema = new mongoose.Schema({
  journalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Journal', required: true, index: true },
  url: { type: String, required: true },
  publicId: { type: String, required: true },
  altText: { type: String, trim: true, maxlength: 200, default: '' },
  width: Number,
  height: Number,
  format: String,
  bytes: Number,
  position: { type: Number, required: true, min: 0 },
}, { timestamps: true, versionKey: false })

imageSchema.index({ journalId: 1, position: 1 })

export const Image = mongoose.model('Image', imageSchema)


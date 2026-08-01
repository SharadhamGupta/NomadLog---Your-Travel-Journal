import mongoose from 'mongoose'

const avatarSchema = new mongoose.Schema({
  url: { type: String, trim: true },
  publicId: { type: String, trim: true },
  altText: { type: String, trim: true, maxlength: 200 },
}, { _id: false })

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true, lowercase: true, minlength: 3, maxlength: 30 },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  passwordHash: { type: String, required: true, select: false },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  bio: { type: String, trim: true, maxlength: 500, default: '' },
  country: { type: String, trim: true, maxlength: 80, default: '' },
  avatar: { type: avatarSchema, default: null },
}, { timestamps: true, versionKey: false })

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    username: this.username,
    email: this.email,
    name: this.name,
    bio: this.bio,
    country: this.country,
    avatar: this.avatar,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

export const User = mongoose.model('User', userSchema)


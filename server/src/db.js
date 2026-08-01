import mongoose from 'mongoose'

let databaseReady = false

export async function connectDatabase(uri) {
  mongoose.set('strictQuery', true)
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
  databaseReady = true
  return mongoose.connection
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
  databaseReady = false
}

export function isDatabaseReady() { return databaseReady }

import { createApp } from './app.js'
import { loadEnv } from './config/env.js'
import { connectDatabase } from './db.js'

const env = loadEnv()
const app = createApp({ env })

app.listen(env.port, async () => {
  console.log(`NomadLog API listening on port ${env.port}`)
  try {
    await connectDatabase(env.mongoUri)
    console.log('MongoDB connected')
  } catch (error) {
    console.warn(`MongoDB unavailable: ${error.message}`)
    console.warn('The health endpoint remains available; authentication requires MongoDB.')
  }
})

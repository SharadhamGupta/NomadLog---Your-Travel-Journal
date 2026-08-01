import 'dotenv/config'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { Journal } from '../src/models/Journal.js'
import { User } from '../src/models/User.js'

if (process.env.NODE_ENV === 'production' || process.env.SEED_DATABASE !== 'true') {
  console.error('Refusing to seed. Set SEED_DATABASE=true in a non-production environment.')
  process.exit(1)
}

await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nomadlog')
const passwordHash = await bcrypt.hash('nomadlog-demo-password', 12)
const stories = [
  { username: 'maya_roams', email: 'maya@nomadlog.test', name: 'Maya Rao', country: 'India', title: 'Monsoon mornings in Munnar', destination: 'Munnar', city: 'Munnar', story: 'Tea gardens, misty roads, and a slower pace than I expected.', tags: ['monsoon', 'slow-travel'] },
  { username: 'jonasnorth', email: 'jonas@nomadlog.test', name: 'Jonas Berg', country: 'Norway', title: 'The quiet edge of Lofoten', destination: 'Lofoten Islands', city: 'Reine', story: 'I followed the weather north and found a coastline that made silence feel generous.', tags: ['islands', 'photography'] },
  { username: 'leila_writes', email: 'leila@nomadlog.test', name: 'Leila Haddad', country: 'Morocco', title: 'A blue hour in Chefchaouen', destination: 'Chefchaouen', city: 'Chefchaouen', story: 'Every turn was another shade of blue, and every doorway seemed to hold a story.', tags: ['cities', 'culture'] },
]

for (const story of stories) {
  const user = await User.findOneAndUpdate({ username: story.username }, { $set: { email: story.email, name: story.name, country: story.country, passwordHash } }, { upsert: true, new: true, setDefaultsOnInsert: true })
  await Journal.findOneAndUpdate({ authorId: user._id, title: story.title }, { $set: { ...story, authorId: user._id, visibility: 'public', travelDate: '2025-08-15', description: story.story.slice(0, 100) } }, { upsert: true, new: true, setDefaultsOnInsert: true })
}

console.log(`Seeded ${stories.length} development journals. Demo password: nomadlog-demo-password`)
await mongoose.disconnect()


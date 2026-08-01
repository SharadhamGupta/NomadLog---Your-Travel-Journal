import 'dotenv/config'

  const requiredInProduction = ['MONGODB_URI', 'JWT_SECRET', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']

export function loadEnv() {
  const env = {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: Number(process.env.PORT || 4000),
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nomadlog',
    jwtSecret: process.env.JWT_SECRET || 'local-development-secret-change-me',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
    cookieName: process.env.COOKIE_NAME || 'nomadlog_session',
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
      apiKey: process.env.CLOUDINARY_API_KEY || '',
      apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    },
  }

  if (env.nodeEnv === 'production') {
    const missing = requiredInProduction.filter((name) => !process.env[name])
    if (missing.length) throw new Error(`Missing production environment variables: ${missing.join(', ')}`)
  }

  if (!Number.isInteger(env.port) || env.port < 1 || env.port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535')
  }

  return env
}

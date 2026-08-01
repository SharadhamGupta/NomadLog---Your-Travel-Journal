import { randomUUID } from 'node:crypto'

export function requestContext(request, response, next) {
  const requestId = randomUUID()
  const startedAt = process.hrtime.bigint()
  request.id = requestId
  response.setHeader('X-Request-Id', requestId)
  response.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6
    console.log(JSON.stringify({ event: 'http_request', requestId, method: request.method, path: request.originalUrl, status: response.statusCode, durationMs: Math.round(durationMs * 100) / 100 }))
  })
  next()
}


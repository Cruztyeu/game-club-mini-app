import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import me from './api/me.js'
import rooms from './api/rooms/index.js'
import joinRoom from './api/rooms/[id]/join.js'

const app = express()
const port = process.env.PORT || 4173
const rootDir = path.dirname(fileURLToPath(import.meta.url))

app.use(express.json())

app.get('/api/health', (_request, response) => {
  response.json({ ok: true, service: 'game-club' })
})

app.get('/api/me', me)
app.all('/api/rooms', rooms)
app.post('/api/rooms/:id/join', (request, response) => {
  request.query = { ...request.query, id: request.params.id }
  return joinRoom(request, response)
})

app.use(express.static(path.join(rootDir, 'dist')))
app.use((_request, response) => {
  response.sendFile(path.join(rootDir, 'dist', 'index.html'))
})

app.listen(port, '0.0.0.0', () => {
  console.log(`Game Club server listening on http://0.0.0.0:${port}`)
})

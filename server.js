import express from 'express'
import cors from 'cors'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const app = express()
const port = process.env.PORT || 4173
const rootDir = path.dirname(fileURLToPath(import.meta.url))

app.use(cors())
app.use(express.json())

app.get('/api/health', (_request, response) => {
  response.json({ ok: true, service: 'game-club' })
})

app.get('/api/profile', (_request, response) => {
  response.json({
    id: 'telegram-user',
    name: 'Игрок',
    balance: 0,
    rating: 1240,
  })
})

app.get('/api/games', (_request, response) => {
  response.json([
    { id: 'backgammon-long', title: 'Длинные нарды', online: true },
    { id: 'backgammon-short', title: 'Короткие нарды', online: true },
    { id: 'durak', title: 'Дурак', online: true },
  ])
})

app.use(express.static(path.join(rootDir, 'dist')))
app.use((_request, response) => {
  response.sendFile(path.join(rootDir, 'dist', 'index.html'))
})

app.listen(port, '0.0.0.0', () => {
  console.log(`Game Club server listening on http://0.0.0.0:${port}`)
})

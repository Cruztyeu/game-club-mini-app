import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import test from 'node:test'
import roomsHandler from '../api/rooms/index.js'

const botToken = 'test-telegram-bot-token'
const telegramId = '7654321'

function signedInitData() {
  const params = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    user: JSON.stringify({ id: Number(telegramId), first_name: 'Room host' }),
  })
  const dataCheckString = [...params.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n')
  const secretKey = createHmac('sha256', 'WebAppData').update(botToken).digest()
  params.set('hash', createHmac('sha256', secretKey).update(dataCheckString).digest('hex'))
  return params.toString()
}

function responseRecorder() {
  return {
    statusCode: 200,
    headers: {},
    payload: undefined,
    setHeader(name, value) {
      this.headers[name] = value
      return this
    },
    status(code) {
      this.statusCode = code
      return this
    },
    json(payload) {
      this.payload = payload
      return this
    },
  }
}

test('creates a room for the verified Telegram user, not an id from request body', async () => {
  const originalEnv = {
    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  }
  const originalFetch = globalThis.fetch
  let rpcRequest

  process.env.TELEGRAM_BOT_TOKEN = botToken
  process.env.SUPABASE_URL = 'https://supabase.example'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key'
  globalThis.fetch = async (url, options) => {
    rpcRequest = { url, options }
    return new Response(JSON.stringify({ id: 'room-1', status: 'waiting' }), { status: 200 })
  }

  try {
    const response = responseRecorder()
    await roomsHandler({
      method: 'POST',
      headers: { 'x-telegram-init-data': signedInitData() },
      body: { gameType: 'durak', stake: 150, hostId: 'attacker-chosen-id' },
      query: {},
    }, response)

    assert.equal(response.statusCode, 201)
    assert.equal(rpcRequest.url, 'https://supabase.example/rest/v1/rpc/create_game_room')
    assert.deepEqual(JSON.parse(rpcRequest.options.body), {
      p_host_id: telegramId,
      p_game_type: 'durak',
      p_stake: 150,
    })
  } finally {
    globalThis.fetch = originalFetch
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})

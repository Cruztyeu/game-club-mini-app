import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import test from 'node:test'
import { verifyTelegramInitData } from '../lib/telegram.js'

const botToken = 'test-telegram-bot-token'
const now = Date.parse('2026-12-27T16:00:00Z')

function signedInitData(user, authDate = Math.floor(now / 1000)) {
  const params = new URLSearchParams({
    auth_date: String(authDate),
    query_id: 'test-query',
    user: JSON.stringify(user),
  })
  const dataCheckString = [...params.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n')
  const secretKey = createHmac('sha256', 'WebAppData').update(botToken).digest()
  const hash = createHmac('sha256', secretKey).update(dataCheckString).digest('hex')
  params.set('hash', hash)
  return params.toString()
}

test('accepts a valid Telegram launch and returns Telegram profile fields', () => {
  const initData = signedInitData({
    id: 123456,
    first_name: 'Алексей',
    last_name: 'Игроков',
    username: 'player_one',
    photo_url: 'https://t.me/i/userpic/320/player.jpg',
  })

  assert.deepEqual(verifyTelegramInitData(initData, botToken, now), {
    telegramId: '123456',
    username: 'player_one',
    firstName: 'Алексей',
    lastName: 'Игроков',
    photoUrl: 'https://t.me/i/userpic/320/player.jpg',
  })
})

test('rejects tampered Telegram launch data', () => {
  const initData = signedInitData({ id: 123456, first_name: 'Alex' })
    .replace('Alex', 'Mallory')

  assert.throws(() => verifyTelegramInitData(initData, botToken, now), /не прошли проверку/)
})

test('rejects stale Telegram launch data', () => {
  const oldAuthDate = Math.floor(now / 1000) - 60 * 60 * 25
  const initData = signedInitData({ id: 123456, first_name: 'Alex' }, oldAuthDate)

  assert.throws(() => verifyTelegramInitData(initData, botToken, now), /устарела/)
})

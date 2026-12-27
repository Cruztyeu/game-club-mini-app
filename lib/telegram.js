import { createHmac, timingSafeEqual } from 'node:crypto'

const MAX_AUTH_AGE_SECONDS = 60 * 60 * 24

export function verifyTelegramInitData(initData, botToken, now = Date.now()) {
  if (!initData || !botToken) {
    throw Object.assign(new Error('Для входа откройте приложение из Telegram.'), { status: 401 })
  }

  const params = new URLSearchParams(initData)
  const suppliedHash = params.get('hash')
  if (!suppliedHash || !/^[a-f0-9]{64}$/i.test(suppliedHash)) {
    throw Object.assign(new Error('Не удалось подтвердить данные Telegram.'), { status: 401 })
  }

  params.delete('hash')
  const dataCheckString = [...params.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n')
  const secretKey = createHmac('sha256', 'WebAppData').update(botToken).digest()
  const expectedHash = createHmac('sha256', secretKey).update(dataCheckString).digest()
  const actualHash = Buffer.from(suppliedHash, 'hex')

  if (actualHash.length !== expectedHash.length || !timingSafeEqual(actualHash, expectedHash)) {
    throw Object.assign(new Error('Данные Telegram не прошли проверку.'), { status: 401 })
  }

  const authDate = Number(params.get('auth_date'))
  const currentTime = Math.floor(now / 1000)
  if (!Number.isInteger(authDate) || authDate > currentTime + 60 || currentTime - authDate > MAX_AUTH_AGE_SECONDS) {
    throw Object.assign(new Error('Сессия Telegram устарела. Закройте и снова откройте Mini App.'), { status: 401 })
  }

  let user
  try {
    user = JSON.parse(params.get('user') ?? 'null')
  } catch {
    throw Object.assign(new Error('Не удалось прочитать профиль Telegram.'), { status: 401 })
  }

  if (!user || !Number.isSafeInteger(user.id) || !user.first_name) {
    throw Object.assign(new Error('В данных Telegram отсутствует профиль игрока.'), { status: 401 })
  }

  return {
    telegramId: String(user.id),
    username: typeof user.username === 'string' ? user.username.slice(0, 64) : null,
    firstName: String(user.first_name).slice(0, 128),
    lastName: typeof user.last_name === 'string' ? user.last_name.slice(0, 128) : null,
    photoUrl: typeof user.photo_url === 'string' ? user.photo_url.slice(0, 2048) : null,
  }
}

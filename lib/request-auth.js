import { verifyTelegramInitData } from './telegram.js'

export function authenticateRequest(request) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN
  if (!botToken) {
    throw Object.assign(
      new Error('Вход через Telegram ещё не настроен. Администратору нужно добавить токен бота в Vercel.'),
      { status: 503 }
    )
  }
  return verifyTelegramInitData(request.headers['x-telegram-init-data'], botToken)
}

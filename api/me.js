import { authenticateRequest } from '../lib/request-auth.js'
import { sendError, supabaseRequest } from '../lib/supabase.js'

export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    return response.status(405).json({ error: 'Метод не поддерживается.' })
  }

  try {
    const user = authenticateRequest(request)
    const profile = await supabaseRequest('rpc/upsert_telegram_profile', {
      method: 'POST',
      body: {
        p_telegram_id: user.telegramId,
        p_username: user.username,
        p_first_name: user.firstName,
        p_last_name: user.lastName,
        p_photo_url: user.photoUrl,
      },
    })
    return response.setHeader('Cache-Control', 'no-store').status(200).json(profile)
  } catch (error) {
    return sendError(response, error)
  }
}

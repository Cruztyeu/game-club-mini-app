import { authenticateRequest } from '../../../lib/request-auth.js'
import { sendError, supabaseRequest } from '../../../lib/supabase.js'

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    return response.status(405).json({ error: 'Метод не поддерживается.' })
  }

  try {
    const user = authenticateRequest(request)
    const roomId = request.query?.id
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(roomId ?? '')) {
      return response.status(400).json({ error: 'Некорректный номер комнаты.' })
    }

    const room = await supabaseRequest('rpc/join_game_room', {
      method: 'POST',
      body: {
        p_room_id: roomId,
        p_guest_id: user.telegramId,
      },
    })
    return response.status(200).json({ room })
  } catch (error) {
    return sendError(response, error)
  }
}

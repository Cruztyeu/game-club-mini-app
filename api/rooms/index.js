import { authenticateRequest } from '../../lib/request-auth.js'
import { sendError, supabaseRequest } from '../../lib/supabase.js'

const GAME_TYPES = new Set(['backgammon-long', 'backgammon-short', 'durak'])
const MIN_STAKE = 10
const MAX_STAKE = 1_000_000

export default async function handler(request, response) {
  try {
    const user = authenticateRequest(request)

    if (request.method === 'GET') {
      const selectedRoom = request.query?.id
      if (selectedRoom && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(selectedRoom)) {
        return response.status(400).json({ error: 'Некорректный номер комнаты.' })
      }
      const filter = selectedRoom
        ? `id=eq.${encodeURIComponent(selectedRoom)}`
        : 'status=eq.waiting'
      const fields = 'select=id,game_type,stake,host_id,host_username,host_first_name,host_photo_url,guest_id,guest_username,guest_first_name,guest_photo_url,status,created_at'
      const rooms = await supabaseRequest(
        `game_rooms?${fields}&${filter}&order=created_at.desc&limit=50`
      )
      if (selectedRoom) {
        const room = rooms[0]
        if (!room || (room.host_id !== user.telegramId && room.guest_id !== user.telegramId)) {
          return response.status(404).json({ error: 'Комната не найдена.' })
        }
        return response.setHeader('Cache-Control', 'no-store').status(200).json({ room })
      }
      const activeRooms = await supabaseRequest(
        `game_rooms?${fields}&status=eq.playing&or=(host_id.eq.${encodeURIComponent(user.telegramId)},guest_id.eq.${encodeURIComponent(user.telegramId)})&order=updated_at.desc&limit=10`
      )
      return response.setHeader('Cache-Control', 'no-store').status(200).json({
        rooms: [...activeRooms, ...rooms],
      })
    }

    if (request.method === 'DELETE') {
      const roomId = request.query?.id
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(roomId ?? '')) {
        return response.status(400).json({ error: 'Некорректный номер комнаты.' })
      }
      const room = await supabaseRequest('rpc/cancel_game_room', {
        method: 'POST',
        body: { p_room_id: roomId, p_host_id: user.telegramId },
      })
      return response.status(200).json({ room })
    }

    if (request.method !== 'POST') {
      response.setHeader('Allow', 'GET, POST, DELETE')
      return response.status(405).json({ error: 'Метод не поддерживается.' })
    }

    const { gameType, stake } = request.body ?? {}
    if (!GAME_TYPES.has(gameType)) {
      return response.status(400).json({ error: 'Выберите доступную игру.' })
    }
    if (!Number.isSafeInteger(stake) || stake < MIN_STAKE || stake > MAX_STAKE) {
      return response.status(400).json({ error: `Ставка должна быть от ${MIN_STAKE} до ${MAX_STAKE} игровых монет.` })
    }

    const room = await supabaseRequest('rpc/create_game_room', {
      method: 'POST',
      body: {
        p_host_id: user.telegramId,
        p_game_type: gameType,
        p_stake: stake,
      },
    })
    return response.status(201).json({ room })
  } catch (error) {
    return sendError(response, error)
  }
}

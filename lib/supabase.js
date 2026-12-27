export function requireSupabaseConfig() {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw Object.assign(
      new Error('Онлайн-комнаты ещё не настроены. Администратору нужно подключить Supabase в Vercel.'),
      { status: 503 }
    )
  }
  return { url: SUPABASE_URL.replace(/\/+$/, ''), key: SUPABASE_SERVICE_ROLE_KEY }
}

export async function supabaseRequest(path, { method = 'GET', body, prefer } = {}) {
  const { url, key } = requireSupabaseConfig()
  const response = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(prefer ? { Prefer: prefer } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: 'no-store',
  })

  const text = await response.text()
  let result
  try {
    result = text ? JSON.parse(text) : null
  } catch {
    result = text
  }

  if (!response.ok) {
    const error = new Error(
      typeof result?.message === 'string' ? result.message : 'Ошибка базы данных.'
    )
    error.status = response.status
    throw error
  }
  return result
}

export function sendError(response, error) {
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500
    ? error.status
    : Number.isInteger(error.status) && error.status === 503
      ? 503
      : 500
  response.status(status).json({
    error: status === 500 ? 'Сервис временно недоступен. Попробуйте позже.' : error.message,
  })
}

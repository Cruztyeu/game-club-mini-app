import { useEffect, useMemo, useState } from 'react'
import './index.css'

const games = [
  {
    id: 'backgammon-long',
    type: 'Нарды',
    title: 'Длинные нарды',
    subtitle: 'Классическая партия',
    icon: '🎲',
    accent: 'gold',
  },
  {
    id: 'backgammon-short',
    type: 'Нарды',
    title: 'Короткие нарды',
    subtitle: 'Быстрый матч',
    icon: '♟',
    accent: 'blue',
  },
  {
    id: 'durak',
    type: 'Карты',
    title: 'Дурак',
    subtitle: 'Подкидной · до 6 карт',
    icon: '♥',
    accent: 'red',
  },
]

function formatCoins(value = 0) {
  return new Intl.NumberFormat('ru-RU').format(value)
}

function mapRoom(room) {
  return {
    id: room.id,
    gameType: room.game_type,
    stake: room.stake,
    hostId: room.host_id,
    hostUsername: room.host_username,
    hostFirstName: room.host_first_name,
    hostPhotoUrl: room.host_photo_url,
    guestId: room.guest_id,
    guestUsername: room.guest_username,
    guestFirstName: room.guest_first_name,
    guestPhotoUrl: room.guest_photo_url,
    status: room.status,
    createdAt: room.created_at,
  }
}

async function telegramApi(path, initData, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-telegram-init-data': initData,
      ...options.headers,
    },
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Не удалось выполнить запрос.')
  return result
}

function App() {
  const [activeGame, setActiveGame] = useState(null)
  const [showProfile, setShowProfile] = useState(false)
  const [profile, setProfile] = useState(null)
  const [initData] = useState(() => window.Telegram?.WebApp?.initData ?? '')
  const [rooms, setRooms] = useState([])
  const [currentRoom, setCurrentRoom] = useState(null)
  const [currentRoomId, setCurrentRoomId] = useState(null)
  const [showCreateRoom, setShowCreateRoom] = useState(false)
  const [selectedGameType, setSelectedGameType] = useState(games[0].id)
  const [stakeInput, setStakeInput] = useState('100')
  const [authLoading, setAuthLoading] = useState(true)
  const [authError, setAuthError] = useState('')
  const [roomError, setRoomError] = useState('')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(() => {
    const webApp = window.Telegram?.WebApp
    if (webApp) {
      webApp.ready()
      webApp.expand()
      webApp.setHeaderColor('#111827')
      webApp.setBackgroundColor('#111827')
    }
  }, [])

  useEffect(() => {
    let active = true
    async function loadProfile() {
      if (!initData) {
        setAuthError('Откройте мини-приложение из Telegram, чтобы войти и видеть общие комнаты.')
        setAuthLoading(false)
        return
      }

      try {
        const player = await telegramApi('/api/me', initData)
        if (active) {
          setProfile(player)
          setAuthError('')
        }
      } catch (error) {
        if (active) setAuthError(error.message)
      } finally {
        if (active) setAuthLoading(false)
      }
    }

    void loadProfile()
    return () => { active = false }
  }, [initData])

  useEffect(() => {
    if (!profile || !initData) return undefined
    let active = true
    const refreshRooms = async () => {
      if (document.visibilityState === 'hidden') return
      try {
        const result = await telegramApi('/api/rooms', initData)
        if (active) {
          setRooms(result.rooms.map(mapRoom))
          setRoomError('')
        }
      } catch (error) {
        if (active) setRoomError(error.message)
      }
    }

    void refreshRooms()
    const interval = window.setInterval(refreshRooms, 5000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [profile, initData])

  useEffect(() => {
    if (!profile || !initData || !currentRoomId) return undefined
    let active = true
    const refreshCurrentRoom = async () => {
      if (document.visibilityState === 'hidden') return
      try {
        const current = await telegramApi(`/api/rooms?id=${encodeURIComponent(currentRoomId)}`, initData)
        if (active) setCurrentRoom(mapRoom(current.room))
      } catch (error) {
        if (active) setRoomError(error.message)
      }
    }

    void refreshCurrentRoom()
    const interval = window.setInterval(refreshCurrentRoom, 3000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [profile, initData, currentRoomId])

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(''), 1800)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const openGame = (game) => {
    setActiveGame(game)
  }

  const createRoom = async (event) => {
    event.preventDefault()
    if (!profile || busy) return
    setBusy(true)
    setRoomError('')
    try {
      const { room } = await telegramApi('/api/rooms', initData, {
        method: 'POST',
        body: JSON.stringify({ gameType: selectedGameType, stake: Number(stakeInput) }),
      })
      setCurrentRoom(mapRoom(room))
      setCurrentRoomId(room.id)
      setShowCreateRoom(false)
    } catch (error) {
      setRoomError(error.message)
    } finally {
      setBusy(false)
    }
  }

  const joinRoom = async (room) => {
    if (!profile) {
      setRoomError('Войдите через Telegram, чтобы подключиться к комнате.')
      return
    }
    if (room.hostId === profile.telegramId || room.guestId === profile.telegramId) {
      setCurrentRoom(room)
      setCurrentRoomId(room.id)
      return
    }
    if (busy) return

    setBusy(true)
    setRoomError('')
    try {
      const result = await telegramApi(`/api/rooms/${room.id}/join`, initData, {
        method: 'POST',
      })
      setCurrentRoom(mapRoom(result.room))
      setCurrentRoomId(result.room.id)
    } catch (error) {
      setRoomError(error.message)
      const latest = await telegramApi('/api/rooms', initData).catch(() => null)
      if (latest) setRooms(latest.rooms.map(mapRoom))
    } finally {
      setBusy(false)
    }
  }

  const cancelRoom = async () => {
    if (!currentRoom || currentRoom.hostId !== profile?.telegramId || busy) return
    setBusy(true)
    setRoomError('')
    try {
      await telegramApi(`/api/rooms?id=${encodeURIComponent(currentRoom.id)}`, initData, {
        method: 'DELETE',
      })
      setRooms((existing) => existing.filter((room) => room.id !== currentRoom.id))
      setCurrentRoom(null)
      setCurrentRoomId(null)
    } catch (error) {
      setRoomError(error.message)
    } finally {
      setBusy(false)
    }
  }

  const getRoomGame = (id) => games.find((game) => game.id === id) ?? games[0]

  return (
    <main className="app-shell">
      {toast && <div className="toast">{toast}</div>}

      {currentRoom ? (
        <OnlineRoom
          room={currentRoom}
          profile={profile}
          onBack={() => {
            setCurrentRoom(null)
            setCurrentRoomId(null)
          }}
          onCancel={() => void cancelRoom()}
          game={getRoomGame(currentRoom.gameType)}
        />
      ) : activeGame ? (
        <GameRoom
          game={activeGame}
          onBack={() => {
            setActiveGame(null)
            setShowProfile(false)
          }}
          onToast={setToast}
        />
      ) : showProfile ? (
        <ProfilePage profile={profile} onBack={() => setShowProfile(false)} />
      ) : (
        <>
          <header className="topbar">
            <div className="brand">
              <div className="brand-mark">ИГ</div>
              <span>Game Club</span>
            </div>
            <button className="profile" type="button" onClick={() => setShowProfile(true)}>
              <span className="coins">◆</span>
              <strong>{profile ? formatCoins(profile.balance) : '—'}</strong>
              <TelegramAvatar url={profile?.photoUrl} name={profile?.firstName ?? '?'} />
            </button>
          </header>

          {!profile && (
            <div className={`auth-banner ${authLoading ? 'loading' : ''}`} role="status">
              <span>{authLoading ? '…' : 'ⓘ'}</span>
              {authLoading ? 'Проверяем профиль Telegram…' : authError}
            </div>
          )}

          <section className="hero">
            <div>
              <p className="eyebrow">СЕГОДНЯ ДОСТУПНО</p>
              <h1>Выберите игру</h1>
            </div>
            <div className="online-badge"><span /> {rooms.length} комнат</div>
          </section>

          <section className="lobby-section">
            <div className="lobby-heading">
              <div><span className="section-kicker">ИГРАЙТЕ ДРУГ С ДРУГОМ</span><h2>Открытые комнаты</h2></div>
              <button
                type="button"
                className="create-room-button"
                onClick={() => {
                  setRoomError('')
                  setShowCreateRoom(true)
                }}
                disabled={!profile}
              >
                <span>＋</span> Создать
              </button>
            </div>
            {roomError && <p className="room-error" role="alert">{roomError}</p>}
            {rooms.length ? (
              <div className="room-list">
                {rooms.map((room) => {
                  const game = getRoomGame(room.gameType)
                  const ownRoom = room.hostId === profile?.telegramId
                  return (
                    <article className="open-room-card" key={room.id}>
                      <div className={`room-game-icon ${game.accent}`}>{game.icon}</div>
                        <div className="open-room-info">
                          <strong>{game.title}</strong>
                          <span>
                            {room.status === 'playing'
                              ? 'Соперник подключён'
                              : ownRoom
                                ? 'Ваша комната'
                                : `Игрок: ${room.hostUsername ? `@${room.hostUsername}` : room.hostFirstName}`}
                          </span>
                        </div>
                      <div className="room-stake">
                        <strong>{formatCoins(room.stake)} <i>◆</i></strong>
                        <span>игровые монеты</span>
                      </div>
                      <button
                        type="button"
                        className={ownRoom || room.status === 'playing' ? 'room-open-button' : 'room-join-button'}
                        disabled={!profile || busy}
                        onClick={() => void joinRoom(room)}
                      >
                        {ownRoom || room.status === 'playing' ? 'Открыть' : busy ? '…' : 'Играть'}
                      </button>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="empty-rooms">
                <span className="empty-room-icon">♟</span>
                <strong>{profile ? 'Пока нет открытых комнат' : 'Войдите, чтобы увидеть комнаты'}</strong>
                <p>{profile ? 'Создайте первую комнату и выберите ставку в игровых монетах.' : 'Профиль подтверждается через Telegram.'}</p>
              </div>
            )}
            <p className="virtual-currency-note">Ставки — виртуальные игровые монеты. Денежные переводы и выплаты не подключены.</p>
          </section>

          <section className="game-grid" aria-label="Доступные игры">
            {games.map((game) => (
              <button
                className={`game-card ${game.accent}`}
                key={game.id}
                type="button"
                onClick={() => openGame(game)}
              >
                <div className="game-icon">{game.icon}</div>
                <div className="game-copy">
                  <span>{game.type}</span>
                  <h2>{game.title}</h2>
                  <p>{game.subtitle}</p>
                </div>
                <div className="play-arrow">›</div>
              </button>
            ))}
          </section>

          <section className="stats">
            <div>
              <span>Сыграно</span>
              <strong>{profile?.gamesPlayed ?? '—'}</strong>
            </div>
            <div>
              <span>Побед</span>
              <strong>{profile?.wins ?? '—'}</strong>
            </div>
            <div>
              <span>Баланс ◆</span>
              <strong>{profile ? formatCoins(profile.balance) : '—'}</strong>
            </div>
          </section>
        </>
      )}
      {showCreateRoom && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShowCreateRoom(false)
        }}>
          <form className="create-room-modal" onSubmit={createRoom}>
            <div className="modal-heading">
              <div><span className="section-kicker">НОВАЯ ПАРТИЯ</span><h2>Создать комнату</h2></div>
              <button type="button" className="modal-close" onClick={() => setShowCreateRoom(false)} aria-label="Закрыть">×</button>
            </div>
            <label className="form-field">
              <span>Игра</span>
              <select value={selectedGameType} onChange={(event) => setSelectedGameType(event.target.value)}>
                {games.map((game) => <option key={game.id} value={game.id}>{game.title}</option>)}
              </select>
            </label>
            <label className="form-field">
              <span>Ставка · игровые монеты</span>
              <input
                type="number"
                min="10"
                max="1000000"
                step="10"
                value={stakeInput}
                onChange={(event) => setStakeInput(event.target.value)}
                required
              />
            </label>
            <p className="modal-currency-note">Это виртуальные очки внутри игры; денежных ставок и выплат пока нет.</p>
            {roomError && <p className="room-error" role="alert">{roomError}</p>}
            <button type="submit" className="primary-button" disabled={busy || !profile}>
              {busy ? 'Создаём комнату…' : 'Опубликовать комнату'}
            </button>
          </form>
        </div>
      )}
    </main>
  )
}

function TelegramAvatar({ url, name, large = false }) {
  const initials = name?.trim()?.[0]?.toLocaleUpperCase('ru-RU') ?? '?'
  return (
    <span className={large ? 'profile-avatar-large' : 'avatar'}>
      {url ? <img src={url} alt="" referrerPolicy="no-referrer" /> : initials}
      {large && <span className="online-indicator" />}
    </span>
  )
}

function ProfilePage({ profile, onBack }) {
  const gamesPlayed = profile?.gamesPlayed ?? 0
  const wins = profile?.wins ?? 0
  const losses = profile?.losses ?? 0
  const totalWon = profile?.totalWon ?? 0
  const totalLost = profile?.totalLost ?? 0
  const winRate = gamesPlayed ? Math.round((wins / gamesPlayed) * 100) : 0
  const name = [profile?.firstName, profile?.lastName].filter(Boolean).join(' ')
  const joined = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })
    : 'сейчас'
  const net = totalWon - totalLost

  return (
    <section className="profile-page">
      <header className="profile-page-header">
        <button className="back-button" type="button" onClick={onBack} aria-label="Назад">‹</button>
        <h1>Профиль</h1>
        <span className="profile-settings" aria-hidden="true">•••</span>
      </header>
      <div className="profile-identity">
        <TelegramAvatar url={profile?.photoUrl} name={name || profile?.username} large />
        <div className="identity-copy">
          <span className="demo-label">ИГРОК GAME CLUB</span>
          <h2>{name || 'Игрок Telegram'}</h2>
          <p>{profile?.username ? `@${profile.username}` : 'Имя из профиля Telegram'} <span>·</span> В клубе с {joined}</p>
        </div>
        <div className="level-chip"><span>УРОВЕНЬ</span><strong>{Math.max(1, Math.floor(wins / 5) + 1)}</strong></div>
      </div>
      <div className="profile-note">
        <span className="note-icon">i</span>
        Баланс и ставки — виртуальные игровые монеты. Пополнения и денежные выплаты не подключены.
      </div>
      <section className="profile-section">
        <div className="section-heading">
          <div><span className="section-kicker">ВАШ ПРОГРЕСС</span><h2>Статистика игры</h2></div>
          <span className="period-chip">За всё время⌄</span>
        </div>
        <div className="profile-stat-grid">
          <div className="profile-stat-card"><span className="stat-icon purple">♟</span><span className="stat-caption">Сыграно партий</span><strong>{formatCoins(gamesPlayed)}</strong><small>завершённые партии</small></div>
          <div className="profile-stat-card"><span className="stat-icon green">↗</span><span className="stat-caption">Победы</span><strong>{formatCoins(wins)}</strong><small>{winRate}% от партий</small></div>
          <div className="profile-stat-card"><span className="stat-icon coral">↘</span><span className="stat-caption">Поражения</span><strong>{formatCoins(losses)}</strong><small>завершённые партии</small></div>
          <div className="profile-stat-card"><span className="stat-icon gold">◆</span><span className="stat-caption">Баланс</span><strong>{formatCoins(profile?.balance ?? 0)}</strong><small>игровые монеты</small></div>
        </div>
      </section>
      <section className="earnings-card">
        <div className="earnings-topline"><div><span className="section-kicker">ИГРОВОЙ БАЛАНС</span><h2>Монеты</h2></div><div className="coin-emblem">◆</div></div>
        <div className="net-amount"><strong>{net > 0 ? '+' : ''}{formatCoins(net)}</strong><span>◆</span></div>
        <p className="net-caption">чистый итог по завершённым играм</p>
        <div className="earnings-breakdown">
          <div className="earning-item"><span className="earning-mark earned">↗</span><div><small>Выиграно</small><strong>{formatCoins(totalWon)} <i>◆</i></strong></div></div>
          <div className="earning-divider" />
          <div className="earning-item"><span className="earning-mark lost">↘</span><div><small>Проиграно</small><strong>{formatCoins(totalLost)} <i>◆</i></strong></div></div>
        </div>
        <div className="profile-empty-activity">
          {gamesPlayed ? 'История активности будет доступна после подключения завершения партий.' : 'Сыграйте первую партию — здесь появится ваша активность.'}
        </div>
      </section>
      <section className="profile-section game-breakdown">
        <div className="section-heading">
          <div><span className="section-kicker">РЕЖИМЫ</span><h2>По играм</h2></div>
          <span className="all-games">{formatCoins(gamesPlayed)} партий</span>
        </div>
        <div className="game-performance-list">
          {games.map((game) => (
            <div className="game-performance" key={game.id}>
              <span className={`performance-icon ${game.id === 'durak' ? 'durak-icon' : game.id === 'backgammon-short' ? 'short-icon' : 'backgammon-icon'}`}>{game.icon}</span>
              <div className="performance-main"><strong>{game.title}</strong><small>Статистика появится после завершённых партий</small></div>
            </div>
          ))}
        </div>
      </section>
      <div className="profile-footnote">Профиль и аватар загружены и проверены через Telegram.</div>
    </section>
  )
}

function OnlineRoom({ room, profile, game, onBack, onCancel }) {
  const ownRoom = room.hostId === profile?.telegramId
  const opponentName = ownRoom
    ? room.guestFirstName || (room.guestUsername ? `@${room.guestUsername}` : null)
    : room.hostFirstName || (room.hostUsername ? `@${room.hostUsername}` : null)
  const opponentPhoto = ownRoom ? room.guestPhotoUrl : room.hostPhotoUrl

  return (
    <section className="online-room">
      <header className="profile-page-header">
        <button className="back-button" type="button" onClick={onBack} aria-label="Назад">‹</button>
        <h1>Игровая комната</h1>
        <span className="room-live-pill"><i />{room.status === 'playing' ? '2 игрока' : 'ОЖИДАНИЕ'}</span>
      </header>
      <div className={`online-room-banner ${game.accent}`}>
        <span className="online-room-game-icon">{game.icon}</span>
        <div><span className="section-kicker">ОТКРЫТАЯ ПАРТИЯ</span><h2>{game.title}</h2></div>
      </div>
      <div className="online-players">
        <div className="online-player">
          <TelegramAvatar url={room.hostPhotoUrl} name={room.hostFirstName} />
          <strong>{ownRoom ? 'Вы' : room.hostFirstName}</strong>
          {room.hostUsername && <span>@{room.hostUsername}</span>}
          <small>Создатель</small>
        </div>
        <div className="versus-mark">VS</div>
        <div className={`online-player ${!opponentName ? 'waiting-player' : ''}`}>
          {opponentName ? (
            <>
              <TelegramAvatar url={opponentPhoto} name={opponentName} />
              <strong>{ownRoom ? opponentName : 'Вы'}</strong>
              {ownRoom ? room.guestUsername && <span>@{room.guestUsername}</span> : null}
              <small>Соперник</small>
            </>
          ) : (
            <>
              <span className="waiting-player-icon">?</span>
              <strong>Ищем соперника</strong>
              <small>Комната видна всем</small>
            </>
          )}
        </div>
      </div>
      <div className="room-stake-panel">
        <span>Ставка комнаты</span>
        <strong>{formatCoins(room.stake)} <i>◆</i></strong>
        <small>Виртуальные игровые монеты — без денежных переводов и выплат.</small>
      </div>
      <div className="room-status-panel">
        <span className={`room-status-dot ${room.status === 'playing' ? 'connected' : ''}`} />
        <div>
          <strong>{room.status === 'playing' ? 'Соперник подключился' : 'Ожидаем второго игрока'}</strong>
          <p>{room.status === 'playing'
            ? 'Подключение игроков работает. Игровые ходы и расчёт результата ещё не реализованы.'
            : 'Комната обновляется автоматически. Когда игрок подключится, он появится здесь.'}</p>
        </div>
      </div>
      <button className="secondary-button room-back-button" type="button" onClick={onBack}>Вернуться к комнатам</button>
      {ownRoom && room.status === 'waiting' && (
        <button className="cancel-room-button" type="button" onClick={onCancel}>Закрыть комнату</button>
      )}
    </section>
  )
}

function GameRoom({ game, onBack, onToast }) {
  const [mode, setMode] = useState(null)

  return (
    <div className="game-room">
      <header className="room-header">
        <button className="back-button" type="button" onClick={onBack} aria-label="Назад">‹</button>
        <div>
          <span>{game.type}</span>
          <h1>{game.title}</h1>
        </div>
        <button className="more-button" type="button" onClick={() => onToast('Настройки игры')}>•••</button>
      </header>

      {!mode ? (
        <section className="mode-select">
          <div className={`mode-art ${game.accent}`}>{game.icon}</div>
          <h2>Начать игру</h2>
          <p>{game.subtitle}</p>
          <button className="primary-button" type="button" onClick={() => setMode('bot')}>
            Играть с ботом
          </button>
          <button className="secondary-button" type="button" onClick={() => onToast('Поиск соперника скоро будет доступен')}>
            Найти соперника
          </button>
        </section>
      ) : game.id === 'durak' ? (
        <DurakGame onToast={onToast} />
      ) : (
        <BackgammonGame variant={game.id} onToast={onToast} />
      )}
    </div>
  )
}

function Dice({ value }) {
  const dots = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  }[value]

  return (
    <div className="dice">
      {Array.from({ length: 9 }, (_, index) => (
        <i key={index} className={dots.includes(index) ? 'visible' : ''} />
      ))}
    </div>
  )
}

function BackgammonGame({ variant, onToast }) {
  const [dice, setDice] = useState([1, 6])
  const [turn, setTurn] = useState('player')
  const [selected, setSelected] = useState(null)
  const [moves, setMoves] = useState(0)

  const points = useMemo(() => {
    if (variant === 'backgammon-long') {
      return [5, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2]
        .map((count, index) => ({ count, owner: index === 23 ? 'bot' : index === 0 || index === 12 ? 'player' : 'none' }))
    }
    return [2, 0, 0, 0, 0, 5, 0, 3, 0, 0, 0, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2]
      .map((count, index) => ({ count, owner: index === 23 || index === 18 ? 'bot' : count ? 'player' : 'none' }))
  }, [variant])

  const roll = () => {
    if (turn !== 'player') return
    const nextDice = [Math.ceil(Math.random() * 6), Math.ceil(Math.random() * 6)]
    setDice(nextDice)
    setMoves((value) => value + 1)
    setTurn('bot')
    onToast(`Выпало ${nextDice.join(' и ')}`)
    window.setTimeout(() => setTurn('player'), 700)
  }

  const selectPoint = (index) => {
    if (turn !== 'player') return
    if (selected === index) {
      setSelected(null)
      return
    }
    setSelected(index)
  }

  return (
    <section className="backgammon">
      <div className="players">
        <div className="player active">
          <div className="mini-avatar player-avatar">А</div>
          <div><span>Вы</span><strong>{15 - moves} фишек</strong></div>
        </div>
        <div className="turn-indicator">{turn === 'player' ? 'ВАШ ХОД' : 'ХОД БОТА'}</div>
        <div className="player bot">
          <div><span>Бот</span><strong>15 фишек</strong></div>
          <div className="mini-avatar bot-avatar">Б</div>
        </div>
      </div>

      <div className="board-frame">
        <div className="wood-rail left-rail" />
        <div className="backgammon-board">
          <div className="board-half left-half">
            <div className="board-row">
              {[5, 4, 3, 2, 1, 0].map((index) => (
                <BoardPoint key={index} point={points[index]} index={index} position="top" selected={selected} onSelect={selectPoint} />
              ))}
            </div>
            <div className="board-row">
              {[6, 7, 8, 9, 10, 11].map((index) => (
                <BoardPoint key={index} point={points[index]} index={index} position="bottom" selected={selected} onSelect={selectPoint} />
              ))}
            </div>
          </div>
          <div className="center-bar" aria-hidden="true" />
          <div className="board-half right-half">
            <div className="board-row">
              {[12, 13, 14, 15, 16, 17].map((index) => (
                <BoardPoint key={index} point={points[index]} index={index} position="top" selected={selected} onSelect={selectPoint} />
              ))}
            </div>
            <div className="board-row">
              {[18, 19, 20, 21, 22, 23].map((index) => (
                <BoardPoint key={index} point={points[index]} index={index} position="bottom" selected={selected} onSelect={selectPoint} />
              ))}
            </div>
          </div>
        </div>
        <div className="wood-rail right-rail" />
      </div>

      <div className="dice-row">
        <Dice value={dice[0]} />
        <Dice value={dice[1]} />
      </div>

      <button
        className="roll-button"
        type="button"
        disabled={turn !== 'player'}
        onClick={roll}
      >
        {turn === 'player' ? 'Бросить кубики' : 'Бот думает…'}
      </button>
    </section>
  )
}

function BoardPoint({ point, index, position, selected, onSelect }) {
  const count = point.count
  return (
    <button
      type="button"
      className={`point ${position} ${(index % 2 === 0) ? 'dark' : 'light'} ${selected === index ? 'selected' : ''}`}
      onClick={() => onSelect(index)}
      aria-label={`Пункт ${index + 1}`}
    >
      <div className="tri" />
      <div className="checkers">
        {Array.from({ length: Math.min(count, 5) }, (_, checkerIndex) => (
          <span
            key={checkerIndex}
            className={point.owner === 'bot' ? 'bot-checker' : 'player-checker'}
          />
        ))}
      </div>
    </button>
  )
}

const suits = [
  { name: '♠', className: 'spade' },
  { name: '♣', className: 'club' },
  { name: '♥', className: 'heart' },
  { name: '♦', className: 'diamond' },
]
const ranks = ['6', '7', '8', '9', '10', 'В', 'Д', 'К', 'Т']

function createDeck() {
  return suits.flatMap((suit) =>
    ranks.map((rank, rankIndex) => ({
      id: `${rank}-${suit.name}`,
      rank,
      suit: suit.name,
      suitClass: suit.className,
      value: rankIndex,
    }))
  ).sort(() => Math.random() - 0.5)
}

function Card({ card, small = false, back = false, selected = false, onClick }) {
  if (back) return <button type="button" className="playing-card back" aria-label="Карта бота" />
  return (
    <button
      type="button"
      className={`playing-card ${card.suitClass} ${small ? 'small' : ''} ${selected ? 'selected' : ''}`}
      onClick={onClick}
    >
      <span className="rank">{card.rank}</span>
      <span className="suit">{card.suit}</span>
      <span className="corner-suit">{card.suit}</span>
    </button>
  )
}

function DurakGame({ onToast }) {
  const [initialDeal] = useState(() => {
    const shuffledDeck = createDeck()
    return {
      deck: shuffledDeck.slice(12),
      player: shuffledDeck.slice(0, 6),
      bot: shuffledDeck.slice(6, 12),
      trump: shuffledDeck[shuffledDeck.length - 1],
    }
  })
  const [deck] = useState(initialDeal.deck)
  const [player, setPlayer] = useState(initialDeal.player)
  const [bot, setBot] = useState(initialDeal.bot)
  const [trump] = useState(initialDeal.trump)
  const [table, setTable] = useState([])
  const [selected, setSelected] = useState(null)
  const [turn, setTurn] = useState('player')

  const attack = (card) => {
    if (turn !== 'player') return
    if (table.length && !table.some((pair) => pair.attack.rank === card.rank)) {
      onToast('Можно подкинуть только карту того же достоинства')
      return
    }
    setTable((value) => [...value, { attack: card, defense: null }])
    setPlayer((value) => value.filter((item) => item.id !== card.id))
    setSelected(card.id)
    setTurn('bot')

    window.setTimeout(() => {
      setBot((value) => {
        const sameSuit = value.find((item) =>
          item.suit === card.suit && item.value > card.value
        )
        const trumpCard = card.suit === trump?.suit
          ? null
          : value.find((item) => item.suit === trump?.suit)
        const defense = sameSuit || trumpCard
        if (defense) {
          setTable((pairs) =>
            pairs.map((pair, index) =>
              index === pairs.length - 1 ? { ...pair, defense } : pair
            )
          )
          return value.filter((item) => item.id !== defense.id)
        }
        return value
      })
      setTurn('player')
    }, 650)
  }

  const clearTable = () => {
    setTable([])
    setSelected(null)
    onToast('Кон взят')
  }

  return (
    <section className="durak-table">
      <div className="durak-header">
        <div className="durak-player">
          <div className="mini-avatar bot-avatar">Б</div>
          <div><strong>Бот</strong><span>{bot.length} карт</span></div>
        </div>
        <div className="turn-indicator">{turn === 'player' ? 'ВАШ ХОД' : 'ХОД БОТА'}</div>
        <div className="trump-card">
          <span>Козырь</span>
          {trump ? <Card card={trump} small /> : null}
        </div>
      </div>

      <div className="bot-hand">
        {bot.slice(0, 8).map((card) => (
          <Card key={card.id} back small />
        ))}
      </div>

      <div className="card-table">
        {table.length === 0 ? (
          <div className="empty-table">
            <span>{trump?.suit}</span>
            <p>Выберите карту для хода</p>
          </div>
        ) : table.map((pair, index) => (
          <div className="pair" key={index}>
            <Card card={pair.attack} small />
            {pair.defense && <Card card={pair.defense} small />}
          </div>
        ))}
      </div>

      <div className="deck-count">
        <div className="deck-stack">
          {Array.from({ length: 3 }, (_, index) => <i key={index} />)}
        </div>
        <span>{deck.length} карт</span>
      </div>

      <div className="table-actions">
        <button type="button" onClick={clearTable}>Бито</button>
        <button type="button" onClick={() => onToast('Ход передан боту')} disabled={turn !== 'player'}>Перевести</button>
      </div>

      <div className="player-hand">
        {player.map((card) => (
          <Card
            key={card.id}
            card={card}
            selected={selected === card.id}
            onClick={() => attack(card)}
          />
        ))}
      </div>
    </section>
  )
}

export default App

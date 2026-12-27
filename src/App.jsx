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

function App() {
  const [activeGame, setActiveGame] = useState(null)
  const [showProfile, setShowProfile] = useState(false)
  const [balance] = useState(0)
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
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(''), 1800)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const openGame = (game) => {
    setActiveGame(game)
  }

  return (
    <main className="app-shell">
      {toast && <div className="toast">{toast}</div>}

      {activeGame ? (
        <GameRoom
          game={activeGame}
          onBack={() => {
            setActiveGame(null)
            setShowProfile(false)
          }}
          onToast={setToast}
        />
      ) : showProfile ? (
        <ProfilePage onBack={() => setShowProfile(false)} />
      ) : (
        <>
          <header className="topbar">
            <div className="brand">
              <div className="brand-mark">ИГ</div>
              <span>Game Club</span>
            </div>
            <button className="profile" type="button" onClick={() => setShowProfile(true)}>
              <span className="coins">◆</span>
              <strong>{balance}</strong>
              <span className="avatar">А</span>
            </button>
          </header>

          <section className="hero">
            <div>
              <p className="eyebrow">СЕГОДНЯ ДОСТУПНО</p>
              <h1>Выберите игру</h1>
            </div>
            <div className="online-badge"><span /> 128 онлайн</div>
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
              <span>Игр сегодня</span>
              <strong>12</strong>
            </div>
            <div>
              <span>Побед</span>
              <strong>8</strong>
            </div>
            <div>
              <span>Рейтинг</span>
              <strong>1 240</strong>
            </div>
          </section>
        </>
      )}
    </main>
  )
}

function ProfilePage({ onBack }) {
  const weeklyResults = [
    { day: 'ПН', value: 34 },
    { day: 'ВТ', value: 54 },
    { day: 'СР', value: 27 },
    { day: 'ЧТ', value: 72 },
    { day: 'ПТ', value: 43 },
    { day: 'СБ', value: 88 },
    { day: 'ВС', value: 62 },
  ]

  return (
    <section className="profile-page">
      <header className="profile-page-header">
        <button className="back-button" type="button" onClick={onBack} aria-label="Назад">‹</button>
        <h1>Профиль</h1>
        <span className="profile-settings" aria-hidden="true">•••</span>
      </header>

      <div className="profile-identity">
        <div className="profile-avatar-large">
          И
          <span className="online-indicator" />
        </div>
        <div className="identity-copy">
          <span className="demo-label">ДЕМО-ПРОФИЛЬ</span>
          <h2>Игрок клуба</h2>
          <p>@gameplayer <span>·</span> В клубе с декабря 2026</p>
        </div>
        <div className="level-chip"><span>УРОВЕНЬ</span><strong>12</strong></div>
      </div>

      <div className="profile-note">
        <span className="note-icon">i</span>
        Статистика показана для примера. Монеты игровые, не реальные деньги.
      </div>

      <section className="profile-section">
        <div className="section-heading">
          <div><span className="section-kicker">ВАШ ПРОГРЕСС</span><h2>Статистика игры</h2></div>
          <span className="period-chip">За всё время⌄</span>
        </div>
        <div className="profile-stat-grid">
          <div className="profile-stat-card">
            <span className="stat-icon purple">♟</span>
            <span className="stat-caption">Сыграно партий</span>
            <strong>46</strong>
            <small>в трёх режимах</small>
          </div>
          <div className="profile-stat-card">
            <span className="stat-icon green">↗</span>
            <span className="stat-caption">Победы</span>
            <strong>29</strong>
            <small>63% побед</small>
          </div>
          <div className="profile-stat-card">
            <span className="stat-icon coral">↘</span>
            <span className="stat-caption">Поражения</span>
            <strong>17</strong>
            <small>37% партий</small>
          </div>
          <div className="profile-stat-card">
            <span className="stat-icon gold">◆</span>
            <span className="stat-caption">Рейтинг</span>
            <strong>1 240</strong>
            <small className="stat-up">↑ 86 за месяц</small>
          </div>
        </div>
      </section>

      <section className="earnings-card">
        <div className="earnings-topline">
          <div>
            <span className="section-kicker">ИГРОВОЙ БАЛАНС</span>
            <h2>Монеты</h2>
          </div>
          <div className="coin-emblem">◆</div>
        </div>
        <div className="net-amount"><strong>+9 250</strong><span>◆</span></div>
        <p className="net-caption">чистый итог за всё время</p>
        <div className="earnings-breakdown">
          <div className="earning-item">
            <span className="earning-mark earned">↗</span>
            <div><small>Выиграно</small><strong>18 450 <i>◆</i></strong></div>
          </div>
          <div className="earning-divider" />
          <div className="earning-item">
            <span className="earning-mark lost">↘</span>
            <div><small>Проиграно</small><strong>9 200 <i>◆</i></strong></div>
          </div>
        </div>
        <div className="weekly-chart">
          <div className="chart-title"><strong>Активность</strong><span>Последние 7 дней</span></div>
          <div className="chart-bars">
            {weeklyResults.map((item) => (
              <div className="chart-column" key={item.day}>
                <div className="chart-track">
                  <span style={{ height: `${item.value}%` }} />
                </div>
                <small>{item.day}</small>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="profile-section game-breakdown">
        <div className="section-heading">
          <div><span className="section-kicker">ЛЮБИМЫЕ РЕЖИМЫ</span><h2>По играм</h2></div>
          <span className="all-games">46 партий</span>
        </div>
        <div className="game-performance-list">
          <div className="game-performance">
            <span className="performance-icon backgammon-icon">🎲</span>
            <div className="performance-main"><strong>Длинные нарды</strong><small>18 партий · 12 побед</small></div>
            <div className="performance-result"><strong>+4 600 <i>◆</i></strong><small>67% побед</small></div>
          </div>
          <div className="game-performance">
            <span className="performance-icon short-icon">♟</span>
            <div className="performance-main"><strong>Короткие нарды</strong><small>15 партий · 9 побед</small></div>
            <div className="performance-result"><strong>+3 150 <i>◆</i></strong><small>60% побед</small></div>
          </div>
          <div className="game-performance">
            <span className="performance-icon durak-icon">♥</span>
            <div className="performance-main"><strong>Дурак</strong><small>13 партий · 8 побед</small></div>
            <div className="performance-result"><strong>+1 500 <i>◆</i></strong><small>62% побед</small></div>
          </div>
        </div>
      </section>

      <div className="profile-footnote">Данные профиля будут сохраняться после подключения аккаунта.</div>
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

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
          onBack={() => setActiveGame(null)}
          onToast={setToast}
        />
      ) : (
        <>
          <header className="topbar">
            <div className="brand">
              <div className="brand-mark">ИГ</div>
              <span>Game Club</span>
            </div>
            <button className="profile" type="button" onClick={() => setToast('Профиль пока в разработке')}>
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
          <div className="board-row upper-row">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((index) => (
              <BoardPoint
                key={index}
                point={points[index]}
                index={index}
                position="top"
                selected={selected}
                onSelect={selectPoint}
              />
            ))}
          </div>
          <div className="center-bar"><span>BAR</span></div>
          <div className="board-row lower-row">
            {[23, 22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12].map((index) => (
              <BoardPoint
                key={index}
                point={points[index]}
                index={index}
                position="bottom"
                selected={selected}
                onSelect={selectPoint}
              />
            ))}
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

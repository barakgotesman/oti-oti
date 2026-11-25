import type { GameEvent, GameState, Premium } from '../engine/types'
import { PixelIcon } from './PixelIcon'

export function Logo() {
  const word = ['א', 'ו', 'ת', 'י']
  return (
    <div className="flex items-center gap-5" aria-label="אותי אותי" style={{ ['--tile' as string]: '46px' }}>
      {[-3, 3].map((tilt) => (
        <div key={tilt} className="flex gap-1" style={{ transform: `rotate(${tilt}deg)` }}>
          {word.map((letter, i) => (
            <div key={i} className="tile">
              {letter}
              <span className="tile__points">{[1, 2, 3, 4][i]}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

interface ScoreboardProps {
  game: GameState
  botThinking: boolean
}

export function Scoreboard({ game, botThinking }: ScoreboardProps) {
  const [me, bot] = game.players
  const myTurn = game.turn === 0 && game.status === 'playing'
  return (
    <section className="win">
      <div className="win__title">
        <span>לוח תוצאות</span>
        <span className="text-sm">תור {game.turnNumber}</span>
      </div>
      <div className="win__body flex flex-col gap-3">
        <div className={`player-card ${myTurn ? 'player-card--active' : ''}`}>
          <div className="flex items-center justify-between">
            <span className="font-display text-lg">{me.name}</span>
            <span className="stat__value">{me.score}</span>
          </div>
          <div className="text-xs text-white/60">{myTurn ? '◄ התור שלך' : 'ממתין'}</div>
        </div>
        <div className={`player-card ${!myTurn && game.status === 'playing' ? 'player-card--active' : ''}`}>
          <div className="flex items-center justify-between">
            <span className="font-display text-lg text-[#ff8a8a]">{bot.name}</span>
            <span className="stat__value">{bot.score}</span>
          </div>
          <div className={`text-xs text-white/60 ${botThinking ? 'animate-pulse' : ''}`}>
            {botThinking ? 'חושב…' : `${bot.rack.length} אותיות במחסן`}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="stat">
            <div className="stat__label">קופה</div>
            <div className="stat__value flex items-center justify-center gap-1">
              <PixelIcon kind="GEM" className="h-5 w-5" />
              <span key={game.pot}>{game.pot}</span>
            </div>
          </div>
          <div className="stat">
            <div className="stat__label">בשקית</div>
            <div className="stat__value">{game.bag.length}</div>
          </div>
        </div>
      </div>
    </section>
  )
}

const LEGEND: ReadonlyArray<readonly [Premium, string]> = [
  ['DL', 'אות ×2'],
  ['TL', 'אות ×3'],
  ['DW', 'מילה ×2'],
  ['TW', 'מילה ×3'],
  ['GEM', 'לוקח את הקופה'],
  ['START', 'משבצת פתיחה (מילה ×2)'],
]

export function describeEvent(event: GameEvent): string {
  const who = event.player === 0 ? 'אתה' : 'הבוט'
  const extra = event.extraWords.length > 0 ? ` (+ ${event.extraWords.join(', ')})` : ''
  const pot = event.potWon > 0 ? ` · קופה ${event.potWon}!` : ''
  switch (event.kind) {
    case 'play':
      return `${who}: ${event.word}${extra} · +${event.score}${pot}`
    case 'steal':
      return `${who} גנב "${event.victimWord}" ← ${event.word}${extra} · +${event.score}${pot}`
    case 'exchange':
      return `${who} החליף אותיות`
    case 'pass':
      return `${who} דילג`
  }
}

export function Sidebar({ log }: { log: readonly GameEvent[] }) {
  const recent = [...log].reverse().slice(0, 9)
  return (
    <div className="flex flex-col gap-4">
      <section className="win">
        <div className="win__title">
          <span>מה קרה</span>
        </div>
        <div className="win__body">
          {recent.length === 0 ? (
            <p className="text-sm text-white/60">עוד לא שוחק כלום. הנח את המילה הראשונה על הכוכב!</p>
          ) : (
            <ul>
              {recent.map((event) => (
                <li
                  key={event.turnNumber}
                  className={`log-item ${event.kind === 'steal' ? 'font-bold text-[#ff8a8a]' : event.player === 0 ? 'text-gold' : ''}`}
                >
                  {describeEvent(event)}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="win">
        <div className="win__title">
          <span>מקרא</span>
        </div>
        <div className="win__body grid grid-cols-1 gap-1.5 text-sm">
          {LEGEND.map(([kind, label]) => (
            <div key={kind} className="flex items-center gap-2">
              <PixelIcon kind={kind} className="h-6 w-6" />
              <span>{label}</span>
            </div>
          ))}
          <p className="mt-2 text-xs text-white/60">
            גניבה: לחץ על מילה מהבוט שמהבהבת באדום. אותיותיה יעלו אליך. הוסף אות מהמחסן, סדר מחדש ושים בכל מקום חוקי.
          </p>
        </div>
      </section>
    </div>
  )
}

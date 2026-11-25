import type { GameEvent, GameState, Premium } from '../engine/types'
import { PixelIcon } from './PixelIcon'

/**
 * The small two-word tile logo used in the in-game header.
 *
 * @param props.size Tile edge length in pixels.
 */
export function Logo({ size = 46 }: { size?: number }) {
  const word = ['א', 'ו', 'ת', 'י']
  return (
    <div className="flex items-center gap-4" aria-label="אותי אותי" style={{ ['--tile' as string]: `${size}px` }}>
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
      <div className="win__body grid grid-cols-2 gap-2 p-2.5">
        <div className={`player-card ${myTurn ? 'player-card--active' : ''}`}>
          <div className="font-display text-base">{me.name}</div>
          <div className="stat__value">{me.score}</div>
          <div className="text-xs text-white/60">{myTurn ? '◄ התור שלך' : 'ממתין'}</div>
        </div>
        <div className={`player-card ${!myTurn && game.status === 'playing' ? 'player-card--active' : ''}`}>
          <div className="font-display text-base text-[#ff8a8a]">{bot.name}</div>
          <div className="stat__value">{bot.score}</div>
          <div className={`text-xs text-white/60 ${botThinking ? 'animate-pulse' : ''}`}>
            {botThinking ? 'חושב…' : `${bot.rack.length} אותיות`}
          </div>
        </div>
        <div className="col-span-2 grid grid-cols-2 gap-2">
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
  ['DL', 'אות ×2 (על במה מחוץ לגבול)'],
  ['TL', 'אות ×3'],
  ['DW', 'מילה ×2'],
  ['TW', 'מילה ×3'],
  ['GEM', 'לוקח את הקופה'],
  ['START', 'כוכבי הפתיחה במרכז (מילה ×2)'],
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

interface SidebarProps {
  log: readonly GameEvent[]
  onCredits: () => void
  sourceUrl: string
}

/**
 * Left-hand column: the recent-moves log, a compact legend of the bonus squares, and the
 * credits / source-code links.
 *
 * @param props.log Every move played so far; the most recent are shown.
 * @param props.onCredits Opens the credits dialog.
 * @param props.sourceUrl Link to the game's source code (AGPL source offer).
 */
export function Sidebar({ log, onCredits, sourceUrl }: SidebarProps) {
  const recent = [...log].reverse().slice(0, 6)
  return (
    <>
      <section className="win">
        <div className="win__title">
          <span>מה קרה</span>
        </div>
        <div className="win__body py-2">
          {recent.length === 0 ? (
            <p className="text-sm text-white/60">עוד לא שוחק כלום. הנח את המילה הראשונה על אחד מכוכבי המרכז!</p>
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
        <div className="win__body grid grid-cols-1 gap-1 py-2 text-xs">
          {LEGEND.map(([kind, label]) => (
            <div key={kind} className="flex items-center gap-2">
              <PixelIcon kind={kind} className="h-5 w-5 shrink-0" />
              <span>{label}</span>
            </div>
          ))}
          <p className="mt-1 text-white/60">
            גניבה: לחץ על מילה מהבוט שמהבהבת באדום. אותיותיה יעלו אליך. הוסף אות מהמחסן, סדר מחדש ושים בכל מקום חוקי.
          </p>
        </div>
      </section>

      <p className="text-center text-xs text-white/80 [text-shadow:1px_1px_0_#000]">
        בהשראת "בונוס" (מטח, 1993)
        <br />
        <button className="underline" onClick={onCredits}>
          קרדיטים ורישיונות
        </button>{' '}
        ·{' '}
        <a className="underline" href={sourceUrl} target="_blank" rel="noopener noreferrer">
          קוד המקור
        </a>
      </p>
    </>
  )
}

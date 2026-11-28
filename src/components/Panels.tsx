import { DISTRIBUTION } from '../engine/tiles'
import type { BaseLetter, GameEvent, Premium } from '../engine/types'

/**
 * The small two-word tile logo used in headers, with each tile showing its real point value.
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
              <span className="tile__points">{DISTRIBUTION[letter as BaseLetter].points}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

/** The bonus squares and what they do, for the legend dialog. */
export const LEGEND: ReadonlyArray<readonly [Premium, string]> = [
  ['DL', 'אות ×2 (על במה מחוץ לגבול)'],
  ['TL', 'אות ×3'],
  ['DW', 'מילה ×2'],
  ['TW', 'מילה ×3'],
  ['GEM', 'לוקח את הקופה'],
  ['START', 'כוכבי הפתיחה במרכז (מילה ×2)'],
]

/** Tooltip text for each bonus square icon on the board: what it is and what it does. */
export const PREMIUM_TIPS: Readonly<Record<Premium, string>> = {
  DL: 'דובדבן · אות ×2 (רק לאות חדשה)',
  TL: 'ענבים · אות ×3 (רק לאות חדשה)',
  DW: 'תפוח · מילה ×2',
  TW: 'אבטיח · מילה ×3',
  GEM: 'יהלום · מי שמניח עליו אות לוקח את כל הקופה!',
  START: 'כוכב פתיחה · המילה הראשונה עוברת כאן (מילה ×2)',
}

/**
 * One-line Hebrew description of a move, for the move log.
 *
 * @param event The move to describe.
 */
export function describeEvent(event: GameEvent): string {
  const who = event.player === 0 ? 'אתה' : 'חתולי'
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

import type { GameEvent } from '../../engine/types'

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
    case 'lock':
      return `${who} הניח מנעול ל־${event.lockValue} תורות 🔒`
    case 'exchange':
      return `${who} החליף אותיות`
    case 'pass':
      return `${who} דילג`
  }
}

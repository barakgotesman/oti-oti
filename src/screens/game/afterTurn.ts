import { FULL_RACK_BONUS, RACK_SIZE, STEAL_BONUS } from '../../engine/constants'
import type { GameEvent } from '../../engine/types'
import { HUMAN } from '../../store/gameStore'

/** A turn worth at least this many points (or any steal or pot) makes the mover cheer. */
const BIG_TURN_POINTS = 20

/**
 * Whether a move deserves the happy jingle: the player scored points with a word (a play or a steal).
 *
 * @param event The move that was just played.
 */
export function celebratesPlayer(event: GameEvent): boolean {
  return event.player === HUMAN && (event.kind === 'play' || event.kind === 'steal') && event.score > 0
}

/** What the after-turn popup shows for one move. */
export interface TurnSummary {
  /** Text in the popup's title bar. */
  readonly title: string
  /** One short sentence saying what the mover did. */
  readonly headline: string
  /** The word played, or "old ← new" for a steal; null when no word was involved. */
  readonly word: string | null
  /** Cross-words formed by the same move, e.g. "+ דג, אל". */
  readonly extra: string | null
  /** Short notes about bonuses: pot, bonus squares, full rack, steal bonus, lock duration. */
  readonly notes: readonly string[]
  /** Points earned, or null for turns that score nothing (lock, exchange, pass). */
  readonly points: number | null
  /** The closing sentence, e.g. "קיבלת 11 נקודות." */
  readonly verdict: string
  /** Which face the character wears. */
  readonly mood: 'happy' | 'cheer' | 'sad'
}

/**
 * Turns a move into the texts of the after-turn popup, in second person for the player ("הנחת",
 * "קיבלת") and third person for the cat ("חתולי הניח", "חתולי קיבל"). Pure, so the wording is testable.
 *
 * @param event The move that was just played.
 */
export function summarizeTurn(event: GameEvent): TurnSummary {
  const me = event.player === HUMAN
  const verb = (mine: string, cat: string): string => (me ? mine : `חתולי ${cat}`)
  const title = me ? 'התור שלך' : 'התור של חתולי'
  const noPoints = me ? 'המהלך עלה לך תור, בלי נקודות.' : 'המהלך עלה לחתולי תור, בלי נקודות.'

  const notes: string[] = []
  const bonusNotes = (): void => {
    if (event.premiumCells.length === 1) notes.push('משבצת בונוס אחת')
    else if (event.premiumCells.length > 1) notes.push(`${event.premiumCells.length} משבצות בונוס`)
    if (event.potWon > 0) notes.push(`${verb('לקחת', 'לקח')} את הקופה: +${event.potWon}`)
  }
  const earned = (points: number): string =>
    me ? `קיבלת ${points} נקודות.` : `חתולי קיבל ${points} נקודות.`

  switch (event.kind) {
    case 'play':
      if (event.placed.length >= RACK_SIZE) notes.push(`בונוס על כל ${RACK_SIZE} האותיות: +${FULL_RACK_BONUS}`)
      bonusNotes()
      return {
        title,
        headline: verb('הנחת מילה', 'הניח מילה'),
        word: event.word,
        extra: event.extraWords.length > 0 ? `+ ${event.extraWords.join(', ')}` : null,
        notes,
        points: event.score,
        verdict: earned(event.score),
        mood: event.score >= BIG_TURN_POINTS || event.potWon > 0 ? 'cheer' : 'happy',
      }
    case 'steal':
      notes.push(`בונוס גניבה: +${STEAL_BONUS}`)
      bonusNotes()
      return {
        title,
        headline: verb('גנבת מילה', 'גנב מילה'),
        word: `${event.victimWord ?? ''} ← ${event.word}`,
        extra: event.extraWords.length > 0 ? `+ ${event.extraWords.join(', ')}` : null,
        notes,
        points: event.score,
        verdict: earned(event.score),
        mood: 'cheer',
      }
    case 'lock':
      return {
        title,
        headline: verb('הנחת מנעול', 'הניח מנעול'),
        word: null,
        extra: null,
        notes: [`המשבצת סגורה ל־${event.lockValue} תורות`],
        points: null,
        verdict: noPoints,
        mood: 'happy',
      }
    case 'exchange':
      return {
        title,
        headline: verb('החלפת את האותיות', 'החליף אותיות'),
        word: null,
        extra: null,
        notes: [],
        points: null,
        verdict: noPoints,
        mood: 'sad',
      }
    case 'pass':
      return {
        title,
        headline: verb('דילגת על התור', 'דילג על התור'),
        word: null,
        extra: null,
        notes: [],
        points: null,
        verdict: me ? 'בלי נקודות.' : 'חתולי לא קיבל נקודות.',
        mood: 'sad',
      }
  }
}

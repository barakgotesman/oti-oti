import { FULL_RACK_BONUS, RACK_SIZE, STEAL_BONUS } from '../../engine/constants'
import type { GameEvent } from '../../engine/types'
import { isHuman, seatName, soleHuman, type GameSetup } from '../../store/setup'
import type { WinTheme } from '../../ui/winThemes'

/** A turn worth at least this many points (or any steal or pot) makes the mover cheer. */
const BIG_TURN_POINTS = 20

/**
 * Whether a move deserves the happy jingle: a person (not a bot) scored points with a word (a play or a steal).
 *
 * @param event The move that was just played.
 * @param setup Who plays each seat.
 */
export function celebratesPlayer(event: GameEvent, setup: GameSetup): boolean {
  return isHuman(setup, event.player) && (event.kind === 'play' || event.kind === 'steal') && event.score > 0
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
  /** The popup's colour by meaning: green when the turn scored, red when it was wasted, blue for a lock. */
  readonly theme: WinTheme
}

/**
 * Turns a move into the texts of the after-turn popup. A lone human is addressed in the second person
 * ("הנחת", "קיבלת"); everyone else (a bot, or either player when two people play) is named in the third
 * person ("חתולי הניח", "דני קיבל"). Pure, so the wording is testable.
 *
 * @param event The move that was just played.
 * @param setup Who plays each seat, which decides the wording and the names.
 */
export function summarizeTurn(event: GameEvent, setup: GameSetup): TurnSummary {
  const me = soleHuman(setup) === event.player
  const name = seatName(setup, event.player)
  const verb = (mine: string, other: string): string => (me ? mine : `${name} ${other}`)
  const title = me ? 'התור שלך' : `התור של ${name}`
  const noPoints = me ? 'המהלך עלה לך תור, בלי נקודות.' : `המהלך עלה ל${name} תור, בלי נקודות.`

  const notes: string[] = []
  const bonusNotes = (): void => {
    if (event.premiumCells.length === 1) notes.push('משבצת בונוס אחת')
    else if (event.premiumCells.length > 1) notes.push(`${event.premiumCells.length} משבצות בונוס`)
    if (event.potWon > 0) notes.push(`${verb('לקחת', 'לקח')} את הקופה: +${event.potWon}`)
  }
  const earned = (points: number): string =>
    me ? `קיבלת ${points} נקודות.` : `${name} קיבל ${points} נקודות.`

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
        theme: 'green',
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
        theme: 'green',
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
        theme: 'blue',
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
        theme: 'red',
      }
    case 'pass':
      return {
        title,
        headline: verb('דילגת על התור', 'דילג על התור'),
        word: null,
        extra: null,
        notes: [],
        points: null,
        verdict: me ? 'בלי נקודות.' : `${name} לא קיבל נקודות.`,
        mood: 'sad',
        theme: 'red',
      }
  }
}

import { toDisplayWord } from './letters'
import { checkMove } from './rules'
import type { GameState, Placement, WordLookup, WordRef } from './types'

export interface PreviewWord {
  /** Display form, with the final letter. */
  readonly text: string
  readonly score: number
}

export type Preview =
  | { readonly status: 'empty' }
  | { readonly status: 'invalid'; readonly reason: string }
  | {
      readonly status: 'valid'
      readonly words: readonly PreviewWord[]
      readonly points: number
      readonly potWon: number
      readonly gain: number
      readonly isSteal: boolean
    }

/** What the tiles currently resting on the board would do if submitted. Pure; changes nothing. */
export function previewMove(
  state: GameState,
  placements: readonly Placement[],
  victim: WordRef | null,
  dict: WordLookup,
): Preview {
  if (placements.length === 0) return { status: 'empty' }
  const checked = checkMove(
    state,
    victim === null ? { kind: 'play', placements } : { kind: 'steal', victim, placements },
    dict,
  )
  if (!checked.ok) return { status: 'invalid', reason: checked.reason }
  return {
    status: 'valid',
    words: checked.resolution.words.map((w) => ({ text: toDisplayWord(w.text), score: w.score })),
    points: checked.points,
    potWon: checked.potWon,
    gain: checked.gain,
    isSteal: checked.isSteal,
  }
}

import { seatName, soleHuman, type GameSetup } from '../../store/setup'

/** What the "game starts" announcement says. */
export interface StartSummary {
  /** The seat that makes the first move. */
  readonly starter: 0 | 1
  /** The big line, e.g. "אתה פותח את המשחק!" or "חתולי פותח את המשחק!". */
  readonly headline: string
  /** Who is playing against whom, e.g. "אתה נגד חתולי". */
  readonly matchup: string
  /** A reminder of how the first move works. */
  readonly hint: string
}

/**
 * The texts of the dialog shown in the middle of the screen when a game begins, saying who opens. A lone
 * human who opens is addressed in the second person; everyone else is named. Pure, so it is testable.
 *
 * @param setup Who plays each seat.
 * @param starter The seat that moves first (seat 0 today).
 */
export function summarizeStart(setup: GameSetup, starter: 0 | 1 = 0): StartSummary {
  const name = seatName(setup, starter)
  const me = soleHuman(setup) === starter
  return {
    starter,
    headline: me ? 'אתה פותח את המשחק!' : `${name} פותח את המשחק!`,
    matchup: `${seatName(setup, 0)} נגד ${seatName(setup, 1)}`,
    hint: 'המילה הראשונה חייבת לכסות אחד מכוכבי המרכז.',
  }
}

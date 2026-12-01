import { createLayout } from '../../engine/constants'
import { clearCells, emptyBoard, wordCells } from '../../engine/grid'
import { normalize } from '../../engine/letters'
import { mulberry32 } from '../../engine/rng'
import { checkMove, createGame, type CheckResult } from '../../engine/rules'
import { tileFor } from '../../engine/tiles'
import type {
  Board,
  BoardLayout,
  BoardTile,
  Direction,
  GameState,
  Move,
  Placement,
  PlayerId,
  Tile,
  WordLookup,
  WordRef,
} from '../../engine/types'

/** The few words the examples use; the how-to-play screen validates against this instead of the full dictionary. */
const EXAMPLE_WORDS: ReadonlySet<string> = new Set(['שלום', 'אש', 'הלב', 'דג', 'דגל', 'לא'].map(normalize))
const exampleDictionary: WordLookup = { has: (word) => EXAMPLE_WORDS.has(word) }

/** One example: a board, the tiles being placed on it, and what the real rules say about that move. */
export interface HowToExample {
  readonly board: Board
  readonly layout: BoardLayout
  readonly pending: readonly Placement[]
  /** The engine's verdict on the move: points and pot if legal, the Hebrew reason if not. */
  readonly check: CheckResult
}

/** The steal example needs a before and an after view of the same move. */
export interface StealExample extends HowToExample {
  readonly victim: WordRef
  /** Ids of the tiles that came off the stolen word (the rest of `pending` came from the rack). */
  readonly liftedIds: ReadonlySet<number>
}

/** Everything the how-to-play screen shows, built once from the game's own rules. */
export interface HowToExamples {
  /** A layout with all the bonus kinds on pedestals, for the overview picture. */
  readonly overview: HowToExample
  readonly first: HowToExample
  readonly connect: HowToExample
  readonly rejected: HowToExample
  readonly letterBonus: HowToExample
  readonly pot: HowToExample & { readonly potBefore: number }
  readonly steal: StealExample
}

interface LaidWord {
  readonly row: number
  readonly col: number
  readonly dir: Direction
  readonly word: string
  readonly owner: PlayerId
}

/**
 * Builds every example by running it through `checkMove`, so the numbers on screen are the numbers the game
 * would really award. Pure; tile ids are local to one call.
 */
export function buildHowToExamples(): HowToExamples {
  let nextId = 1
  const make = (letter: string): Tile => tileFor(letter, nextId++)

  const layout = createLayout([
    [0, 5, 'DL'],
    [0, 8, 'GEM'],
  ])

  /** A board with the given words already laid, plus the tiles of each word. */
  const boardWith = (words: readonly LaidWord[]): { board: Board; laid: Tile[][] } => {
    const grid: (BoardTile | null)[][] = emptyBoard().map((row) => [...row])
    const laid = words.map(({ row, col, dir, word, owner }) =>
      Array.from(word, (letter, i) => {
        const tile = make(letter)
        grid[dir === 'down' ? row + i : row][dir === 'across' ? col + i : col] = { tile, owner }
        return tile
      }),
    )
    return { board: grid, laid }
  }

  /** The state of a game where the human holds `rack` and the pot is `pot`. */
  const stateOf = (board: Board, boardLayout: BoardLayout, rack: readonly Tile[], pot: number): GameState => {
    const base = createGame(mulberry32(1))
    return { ...base, board, layout: boardLayout, pot, players: [{ ...base.players[0], rack }, base.players[1]] }
  }

  /** A play of `word`'s letters laid one per spot, judged by the real rules. */
  const play = (
    board: Board,
    boardLayout: BoardLayout,
    word: string,
    spots: readonly (readonly [number, number])[],
    pot = 0,
  ): HowToExample => {
    const tiles = Array.from(word, make)
    const pending = spots.map(([row, col], i) => ({ row, col, tile: tiles[i] }))
    const move: Move = { kind: 'play', placements: pending }
    return { board, layout: boardLayout, pending, check: checkMove(stateOf(board, boardLayout, tiles, pot), move, exampleDictionary) }
  }

  const bot = 1 as const

  // The overview board: a few words and every kind of bonus pedestal around the border.
  const overviewLayout = createLayout([
    [0, 3, 'GEM'],
    [0, 8, 'DL'],
    [4, 0, 'TW'],
    [8, 0, 'DW'],
    [11, 5, 'TL'],
    [5, 11, 'DL'],
    [11, 9, 'GEM'],
    [9, 11, 'DW'],
  ])
  const shalom = boardWith([{ row: 5, col: 4, dir: 'across', word: 'שלום', owner: bot }])
  const overview = play(shalom.board, overviewLayout, 'א', [[4, 4]])

  const first = play(emptyBoard(), layout, 'שלום', [
    [5, 4],
    [5, 5],
    [5, 6],
    [5, 7],
  ])
  const connect = play(shalom.board, layout, 'א', [[4, 4]])
  const rejected = play(shalom.board, layout, 'ט', [[4, 6]])

  const heart = boardWith([{ row: 1, col: 5, dir: 'down', word: 'לב', owner: bot }])
  const letterBonus = play(heart.board, layout, 'ה', [[0, 5]])

  const al = boardWith([{ row: 1, col: 8, dir: 'across', word: 'אל', owner: bot }])
  const potBefore = 12
  const pot = { ...play(al.board, layout, 'ל', [[0, 8]], potBefore), potBefore }

  // Steal: the bot's "דג" is lifted, an ל from the rack joins it, and "דגל" is laid back down. The word sits on
  // the centre stars because it is the only one on the board: once it is lifted, the new word counts as a first word.
  const fish = boardWith([{ row: 5, col: 5, dir: 'across', word: 'דג', owner: bot }])
  const victim: WordRef = { row: 5, col: 5, dir: 'across', length: 2 }
  const extra = make('ל')
  const lifted = fish.laid[0]
  const placements: Placement[] = [...lifted, extra].map((tile, i) => ({ row: 5, col: 5 + i, tile }))
  const stealCheck = checkMove(
    stateOf(fish.board, layout, [extra], 0),
    { kind: 'steal', victim, placements },
    exampleDictionary,
  )
  const steal: StealExample = {
    board: fish.board,
    layout,
    pending: placements,
    check: stealCheck,
    victim,
    liftedIds: new Set(lifted.map((t) => t.id)),
  }

  return { overview, first, connect, rejected, letterBonus, pot, steal }
}

/** The board as the thief sees it after lifting the stolen word, for the "after" picture. */
export function liftedBoard(example: StealExample): Board {
  return clearCells(example.board, wordCells(example.victim))
}

import {
  FULL_RACK_BONUS,
  isPlayable,
  LOCKED_REASON,
  LOCK_VALUES,
  MAX_CONSECUTIVE_PASSES,
  POT_ANTE,
  RACK_SIZE,
  STEAL_BONUS,
} from './constants'
import { clearCells, emptyBoard, inBounds, isBoardEmpty, isLocked, stealableWords, wordCells } from './grid'
import { resolvePlacement, type Resolution } from './placement'
import { shuffle, type Rng } from './rng'
import { randomLayout } from './constants'
import { createBag } from './tiles'
import type {
  Board,
  Cell,
  GameEvent,
  GameState,
  Lock,
  Move,
  Placement,
  PlayerId,
  PlayerState,
  Tile,
  WordLookup,
  WordRef,
} from './types'

export type MoveResult =
  | { readonly ok: true; readonly state: GameState; readonly event: GameEvent }
  | { readonly ok: false; readonly reason: string }

export function otherPlayer(id: PlayerId): PlayerId {
  return id === 0 ? 1 : 0
}

function draw(rack: readonly Tile[], bag: readonly Tile[]): { rack: Tile[]; bag: Tile[] } {
  const need = Math.max(0, RACK_SIZE - rack.length)
  return { rack: [...rack, ...bag.slice(0, need)], bag: bag.slice(need) }
}

/**
 * Starts a game: shuffled bag, a full rack for each player and a random board.
 *
 * @param rng Source of randomness.
 * @param names Display names, in seat order.
 * @param woolBalls Wool balls (wild tiles) to put in the bag; only a game of two people has them.
 */
export function createGame(
  rng: Rng,
  names: readonly [string, string] = ['אתה', 'חתולי'],
  woolBalls = 0,
): GameState {
  const bag = createBag(rng, woolBalls)
  const a = draw([], bag)
  const b = draw([], a.bag)
  const player = (id: PlayerId, rack: Tile[]): PlayerState => ({
    id,
    name: names[id],
    rack,
    score: 0,
    locksLeft: [...LOCK_VALUES],
  })
  return {
    players: [player(0, a.rack), player(1, b.rack)],
    board: emptyBoard(),
    layout: randomLayout(rng), // drawn after the racks, so a seed's tiles don't depend on the board
    bag: b.bag,
    pot: 0,
    locks: [],
    turn: 0,
    turnNumber: 1,
    consecutivePasses: 0,
    status: 'playing',
    log: [],
  }
}

export type CheckResult =
  | {
      readonly ok: true
      readonly isSteal: boolean
      readonly resolution: Resolution
      /** The board once any stolen word has been lifted off, before the new tiles go down. */
      readonly baseBoard: Board
      /** Cells emptied by lifting the stolen word. */
      readonly lifted: readonly Cell[]
      readonly victimWord?: string
      readonly rackTilesUsed: readonly Tile[]
      /** Points including bonuses, excluding the pot. */
      readonly points: number
      readonly potWon: number
      readonly gain: number
    }
  | { readonly ok: false; readonly reason: string }

const fail = (reason: string): CheckResult => ({ ok: false, reason })

const sameWord = (a: WordRef, b: WordRef): boolean =>
  a.row === b.row && a.col === b.col && a.dir === b.dir && a.length === b.length

/** Validates a play or steal for the player whose turn it is, and prices it. Pure. */
export function checkMove(
  state: GameState,
  move: Extract<Move, { kind: 'play' | 'steal' }>,
  dict: WordLookup,
): CheckResult {
  const me = state.players[state.turn]
  const { placements } = move
  if (new Set(placements.map((p) => p.tile.id)).size !== placements.length) return fail('אותיות כפולות במהלך')

  let baseBoard = state.board
  let lifted: Cell[] = []
  let victimIds = new Set<number>()
  let victimWord: string | undefined

  if (move.kind === 'steal') {
    const victim = stealableWords(state.board, me.id).find((w) => sameWord(w, move.victim))
    if (victim === undefined) return fail('אי אפשר לגנוב את המילה הזו')
    lifted = wordCells(victim)
    const victimTiles = lifted.map(({ row, col }) => state.board[row][col]!.tile)
    victimIds = new Set(victimTiles.map((t) => t.id))
    victimWord = victimTiles.map((t) => t.letter).join('')
    baseBoard = clearCells(state.board, lifted)
    const placedIds = new Set(placements.map((p) => p.tile.id))
    for (const id of victimIds) {
      if (!placedIds.has(id)) return fail('בגניבה חייבים להשתמש בכל אותיות המילה הגנובה')
    }
  }

  const rackById = new Map(me.rack.map((t) => [t.id, t]))
  const rackTilesUsed = placements.map((p) => p.tile).filter((t) => !victimIds.has(t.id))
  for (const tile of rackTilesUsed) {
    const held = rackById.get(tile.id)
    if (held?.wild === true) {
      if (tile.wild !== true || tile.bound !== true || tile.points !== 0) return fail('בחר אות לכדור הצמר')
    } else if (held?.letter !== tile.letter || tile.wild === true) {
      return fail('האותיות אינן במחסן שלך')
    }
  }
  if (move.kind === 'steal' && rackTilesUsed.length === 0) return fail('בגניבה חייבים להוסיף אות מהמחסן')

  const resolved = resolvePlacement(baseBoard, state.layout, placements, dict, state.locks)
  if (!resolved.ok) return fail(resolved.reason)

  const isSteal = move.kind === 'steal'
  const points =
    resolved.resolution.wordsScore +
    (isSteal ? STEAL_BONUS : 0) +
    (rackTilesUsed.length === RACK_SIZE ? FULL_RACK_BONUS : 0)
  const potWon = resolved.resolution.gems.length > 0 ? state.pot + POT_ANTE : 0
  return {
    ok: true,
    isSteal,
    resolution: resolved.resolution,
    baseBoard,
    lifted,
    victimWord,
    rackTilesUsed,
    points,
    potWon,
    gain: points + potWon,
  }
}

function withPlayer(players: readonly [PlayerState, PlayerState], next: PlayerState): readonly [PlayerState, PlayerState] {
  return next.id === 0 ? [next, players[1]] : [players[0], next]
}

function placeTiles(board: Board, placements: readonly Placement[], owner: PlayerId): Board {
  const next = board.map((row) => [...row])
  for (const p of placements) next[p.row][p.col] = { tile: p.tile, owner }
  return next
}

interface Pending {
  readonly players: readonly [PlayerState, PlayerState]
  readonly board: Board
  readonly bag: readonly Tile[]
  readonly pot: number
}

/**
 * Validates a lock move for the player whose turn it is: they must still own a lock of that value,
 * and the target must be an empty, playable square that is not already locked. Locks wait until the
 * first word is down, so they can't be used to wall off the opening stars. Pure.
 *
 * @returns An error reason, or `null` when the lock is legal.
 */
export function checkLock(state: GameState, move: Extract<Move, { kind: 'lock' }>): string | null {
  const me = state.players[state.turn]
  if (!me.locksLeft.includes(move.value)) return 'לא נשארו לך מנעולים כאלה'
  if (isBoardEmpty(state.board)) return 'אפשר להניח מנעולים רק אחרי שהונחה המילה הראשונה'
  if (
    !inBounds(move.row, move.col) ||
    !isPlayable(state.layout, move.row, move.col) ||
    state.board[move.row][move.col] !== null
  ) {
    return 'אפשר להניח מנעול רק על משבצת ריקה בלוח'
  }
  if (isLocked(state.locks, move.row, move.col)) return LOCKED_REASON
  return null
}

/**
 * Ends the current turn: hands play to the other player, ticks every active lock down by one
 * (dropping those that run out) and then adds a lock placed this turn, so a lock of N holds for the
 * next N turns of either player.
 *
 * @param added A lock placed this turn; it is not ticked on the turn it is placed.
 */
function finishTurn(
  state: GameState,
  pending: Pending,
  event: GameEvent,
  passed: boolean,
  added?: Lock,
): MoveResult {
  const mover = pending.players[state.turn]
  const consecutivePasses = passed ? state.consecutivePasses + 1 : 0
  const over =
    consecutivePasses >= MAX_CONSECUTIVE_PASSES || (pending.bag.length === 0 && mover.rack.length === 0)
  const locks = state.locks
    .map((l) => ({ ...l, turnsLeft: l.turnsLeft - 1 }))
    .filter((l) => l.turnsLeft > 0)
  return {
    ok: true,
    event,
    state: {
      ...pending,
      layout: state.layout,
      locks: added === undefined ? locks : [...locks, added],
      turn: otherPlayer(state.turn),
      turnNumber: state.turnNumber + 1,
      consecutivePasses,
      status: over ? 'over' : 'playing',
      log: [...state.log, event],
    },
  }
}

export function applyMove(state: GameState, move: Move, dict: WordLookup, rng: Rng): MoveResult {
  if (state.status !== 'playing') return { ok: false, reason: 'המשחק הסתיים' }

  const me = state.players[state.turn]
  const base: GameEvent = {
    turnNumber: state.turnNumber,
    kind: 'pass',
    player: me.id,
    word: '',
    extraWords: [],
    score: 0,
    potWon: 0,
    placed: [],
    premiumCells: [],
  }

  if (move.kind === 'pass') return finishTurn(state, state, base, true)

  if (move.kind === 'lock') {
    const reason = checkLock(state, move)
    if (reason !== null) return { ok: false, reason }
    const spent = me.locksLeft.indexOf(move.value)
    const locksLeft = me.locksLeft.filter((_, i) => i !== spent)
    return finishTurn(
      state,
      { ...state, players: withPlayer(state.players, { ...me, locksLeft }) },
      {
        ...base,
        kind: 'lock',
        lockValue: move.value,
        placed: [{ row: move.row, col: move.col }],
      },
      false,
      { row: move.row, col: move.col, turnsLeft: move.value, owner: me.id },
    )
  }

  if (move.kind === 'exchange') {
    if (state.bag.length < RACK_SIZE) return { ok: false, reason: 'אין מספיק אותיות בשקית להחלפה' }
    const drawn = draw([], shuffle([...state.bag, ...me.rack], rng))
    return finishTurn(
      state,
      { ...state, players: withPlayer(state.players, { ...me, rack: drawn.rack }), bag: drawn.bag },
      { ...base, kind: 'exchange' },
      true,
    )
  }

  const checked = checkMove(state, move, dict)
  if (!checked.ok) return { ok: false, reason: checked.reason }

  const usedIds = new Set(checked.rackTilesUsed.map((t) => t.id))
  const drawn = draw(
    me.rack.filter((t) => !usedIds.has(t.id)),
    state.bag,
  )
  const [main, ...cross] = checked.resolution.words
  const event: GameEvent = {
    ...base,
    kind: checked.isSteal ? 'steal' : 'play',
    word: main.text,
    extraWords: cross.map((w) => w.text),
    victimWord: checked.victimWord,
    score: checked.gain,
    potWon: checked.potWon,
    placed: move.placements.map(({ row, col }) => ({ row, col })),
    premiumCells: checked.resolution.premiumCells,
  }
  return finishTurn(
    state,
    {
      players: withPlayer(state.players, { ...me, rack: drawn.rack, score: me.score + checked.gain }),
      board: placeTiles(checked.baseBoard, move.placements, me.id),
      bag: drawn.bag,
      pot: checked.potWon > 0 ? 0 : state.pot + POT_ANTE,
    },
    event,
    false,
  )
}

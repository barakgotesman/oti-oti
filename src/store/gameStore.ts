import { create } from 'zustand'
import { DIFFICULTIES, type BotDifficultyConfig, type Difficulty } from '../bot/config'
import { decideBotMove, planBotTurn } from '../bot/search'
import { thinkDuration } from '../bot/thinking'
import type { Dictionary } from '../dictionary'
import { loadDictionary } from '../dictionary/loader'
import { LOCKED_REASON } from '../engine/constants'
import { clearCells, inBounds, isLocked, wordCells } from '../engine/grid'
import { mulberry32, type Rng } from '../engine/rng'
import { applyMove, createGame } from '../engine/rules'
import type { Board, GameEvent, GameState, LockValue, Move, Placement, Tile, WordRef } from '../engine/types'
import { deserializeGame, serializeGame, type SavedGame } from './persistence'

export const HUMAN = 0
export const BOT = 1

/** A stolen word that has been lifted off the board; its tiles must all be laid down again. */
export interface Lift {
  readonly victim: WordRef
  readonly tiles: readonly Tile[]
}

interface GameStore {
  dict: Dictionary | null
  loadError: string | null
  game: GameState | null
  difficulty: Difficulty
  botConfig: BotDifficultyConfig
  /** Tiles resting on the board that have not been submitted yet. */
  pending: readonly Placement[]
  lift: Lift | null
  /** Tile picked by click, waiting for a square to be clicked (the click alternative to dragging). */
  selectedTileId: number | null
  /** The lock picked by click, waiting for a square (null when none is selected). */
  lockValue: LockValue | null
  message: string | null
  /** Bumps on every illegal submit, so the UI can replay the "no" feedback. */
  rejectCount: number
  /** The last move played, so the UI can celebrate it. Changes identity on every move. */
  lastEvent: GameEvent | null
  botThinking: boolean
  /** When the bot began thinking this turn (ms since epoch), for the on-screen meter; null otherwise. */
  botThinkStart: number | null
  /** How long the bot will think this turn if nobody hurries it. */
  botThinkMs: number
  /** When the current game began (ms since epoch), for the on-screen clock. */
  startedAt: number
  /** When the game ended (ms since epoch), freezing the clock; null while it is still running. */
  endedAt: number | null

  init: () => Promise<void>
  newGame: () => void
  /** Ends the game right now (the "סיום משחק" button); the higher score wins. */
  endGame: () => void
  /** Starts a fresh game; the caller navigates to the game route. */
  startGame: () => void
  setDifficulty: (difficulty: Difficulty) => void
  selectTile: (tileId: number | null) => void
  placeTile: (tileId: number, row: number, col: number) => boolean
  clickCell: (row: number, col: number) => boolean
  unplaceTile: (tileId: number) => void
  liftWord: (victim: WordRef) => void
  recall: () => void
  submit: () => void
  exchange: () => void
  pass: () => void
  /** Picks a lock from the hand (click again to put it back); the next empty square clicked gets it. */
  selectLock: (value: LockValue) => void
  /** Spends the player's turn locking this empty square, with the dragged lock or else the selected one. */
  placeLock: (row: number, col: number, value?: LockValue) => boolean
  runBotTurn: () => Promise<void>
  /** Makes the bot decide right now with the few ideas it has had time for. */
  hurryBot: () => void
}

const DIFFICULTY_KEY = 'oti-oti:difficulty'

/**
 * The difficulty the player picked last time, or "medium" on the first visit or if storage is unavailable.
 */
function readDifficulty(): Difficulty {
  try {
    const saved = window.localStorage.getItem(DIFFICULTY_KEY)
    if (saved === 'easy' || saved === 'medium' || saved === 'hard') return saved
  } catch {
    // Storage blocked: fall back to the default.
  }
  return 'medium'
}

const SAVE_KEY = 'oti-oti:save'

/**
 * Stores the game in progress so a refresh can offer "continue"; a finished game clears the save instead.
 * Storage failures are ignored: the game just won't survive a refresh.
 *
 * @param game The state to remember.
 * @param difficulty The bot difficulty it is being played at.
 * @param startedAt When the game began (ms since epoch), for the clock.
 */
function persistGame(game: GameState, difficulty: Difficulty, startedAt: number): void {
  try {
    if (game.status === 'over') window.localStorage.removeItem(SAVE_KEY)
    else window.localStorage.setItem(SAVE_KEY, serializeGame({ game, difficulty, startedAt }))
  } catch {
    // Storage blocked or full: carry on without saving.
  }
}

/**
 * The game saved by `persistGame`, or `null` if there is none or it can't be read.
 */
function readSavedGame(): SavedGame | null {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY)
    return raw === null ? null : deserializeGame(raw)
  } catch {
    return null
  }
}

/** Bumped on every new game so a stale bot turn can't land in a fresh game. */
let epoch = 0
/** Ends the bot's current think early (the hurry button, or a game ending); null when it isn't thinking. */
let wakeBot: (() => void) | null = null
const newRng = (): Rng => mulberry32((Date.now() ^ (Math.random() * 0xffffffff)) >>> 0)

const idle = {
  pending: [] as readonly Placement[],
  lift: null as Lift | null,
  selectedTileId: null,
  message: null,
  lockValue: null as LockValue | null,
}

/** The board as the player sees it while a stolen word is lifted off. */
export function visibleBoard(game: GameState, lift: Lift | null): Board {
  return lift === null ? game.board : clearCells(game.board, wordCells(lift.victim))
}

/** Tiles the human can currently lay: the rack plus any lifted stolen tiles. */
export function handTiles(game: GameState, lift: Lift | null): readonly Tile[] {
  return [...game.players[HUMAN].rack, ...(lift?.tiles ?? [])]
}

export const useGameStore = create<GameStore>((set, get) => {
  const isMyTurn = (): boolean => {
    const { game } = get()
    return game !== null && game.status === 'playing' && game.turn === HUMAN
  }

  const send = (move: Move): boolean => {
    const { game, dict } = get()
    if (game === null || dict === null) return false
    const result = applyMove(game, move, dict, newRng())
    if (!result.ok) {
      set({ message: result.reason, rejectCount: get().rejectCount + 1 })
      return false
    }
    set({ game: result.state, lastEvent: result.event, ...idle })
    persistGame(result.state, get().difficulty, get().startedAt)
    return true
  }

  return {
    dict: null,
    loadError: null,
    game: null,
    difficulty: readDifficulty(),
    botConfig: DIFFICULTIES[readDifficulty()],
    lastEvent: null,
    botThinking: false,
    botThinkStart: null,
    botThinkMs: 0,
    rejectCount: 0,
    startedAt: Date.now(),
    endedAt: null,
    ...idle,

    init: async () => {
      if (get().dict !== null) return
      try {
        const dict = await loadDictionary()
        // A game left unfinished before a refresh comes back with the dictionary in one update, so a route
        // that needs the game (/game) never sees "dictionary loaded, game missing" and redirects by mistake.
        const saved = readSavedGame()
        if (saved !== null && get().game === null) {
          set({
            dict,
            game: saved.game,
            startedAt: saved.startedAt,
            difficulty: saved.difficulty,
            botConfig: DIFFICULTIES[saved.difficulty],
          })
        } else {
          set({ dict })
        }
      } catch (error) {
        set({ loadError: error instanceof Error ? error.message : 'טעינת המילון נכשלה' })
      }
    },

    newGame: () => {
      epoch++
      const game = createGame(newRng())
      const startedAt = Date.now()
      wakeBot?.()
      set({ game, lastEvent: null, botThinking: false, botThinkStart: null, startedAt, endedAt: null, ...idle })
      persistGame(game, get().difficulty, startedAt)
    },

    endGame: () => {
      const { game } = get()
      if (game === null || game.status === 'over') return
      epoch++ // a bot turn still in flight must not land after the game is over
      const over: GameState = { ...game, status: 'over' }
      wakeBot?.()
      set({ game: over, botThinking: false, botThinkStart: null, endedAt: Date.now(), ...idle })
      persistGame(over, get().difficulty, get().startedAt)
    },

    startGame: () => {
      get().newGame()
    },

    setDifficulty: (difficulty) => {
      try {
        window.localStorage.setItem(DIFFICULTY_KEY, difficulty)
      } catch {
        // The choice just won't be remembered.
      }
      set({ difficulty, botConfig: DIFFICULTIES[difficulty] })
    },

    selectTile: (tileId) => set({ selectedTileId: get().selectedTileId === tileId ? null : tileId }),

    placeTile: (tileId, row, col) => {
      const { game, lift, pending } = get()
      if (game === null || !isMyTurn() || !inBounds(row, col)) return false
      const tile = handTiles(game, lift).find((t) => t.id === tileId)
      if (tile === undefined) return false
      if (isLocked(game.locks, row, col)) {
        set({ message: LOCKED_REASON })
        return false
      }
      const occupied =
        visibleBoard(game, lift)[row][col] !== null ||
        pending.some((p) => p.row === row && p.col === col && p.tile.id !== tileId)
      if (occupied) return false
      set({
        pending: [...pending.filter((p) => p.tile.id !== tileId), { row, col, tile }],
        selectedTileId: null,
        message: null,
      })
      return true
    },

    clickCell: (row, col) => {
      const { selectedTileId, placeTile } = get()
      return selectedTileId !== null && placeTile(selectedTileId, row, col)
    },

    unplaceTile: (tileId) =>
      set({ pending: get().pending.filter((p) => p.tile.id !== tileId), message: null }),

    liftWord: (victim) => {
      const { game, pending } = get()
      if (game === null || !isMyTurn() || pending.length > 0) return
      const tiles = wordCells(victim).map(({ row, col }) => game.board[row][col]?.tile)
      if (tiles.some((t) => t === undefined)) return
      set({ lift: { victim, tiles: tiles as Tile[] }, selectedTileId: null, message: null })
    },

    recall: () => set({ ...idle }),

    submit: () => {
      const { pending, lift } = get()
      if (!isMyTurn() || pending.length === 0) return
      send(lift === null ? { kind: 'play', placements: pending } : { kind: 'steal', victim: lift.victim, placements: pending })
    },

    exchange: () => {
      if (isMyTurn()) {
        set({ ...idle })
        send({ kind: 'exchange' })
      }
    },

    pass: () => {
      if (isMyTurn()) {
        set({ ...idle })
        send({ kind: 'pass' })
      }
    },

    selectLock: (value) => {
      const { game, pending, lift, lockValue } = get()
      if (lockValue === value) {
        set({ lockValue: null })
        return
      }
      if (game === null || !isMyTurn() || pending.length > 0 || lift !== null) return
      if (!game.players[HUMAN].locksLeft.includes(value)) return
      set({ lockValue: value, selectedTileId: null, message: null })
    },

    placeLock: (row, col, value) => {
      const { game, pending, lift, lockValue } = get()
      const chosen = value ?? lockValue
      if (chosen === null || game === null || !isMyTurn() || pending.length > 0 || lift !== null) return false
      return send({ kind: 'lock', row, col, value: chosen })
    },

    hurryBot: () => {
      if (get().botThinking) wakeBot?.()
    },

    runBotTurn: async () => {
      const { game, dict, botConfig, botThinking } = get()
      if (game === null || dict === null || botThinking) return
      if (game.status !== 'playing' || game.turn !== BOT) return

      const startedIn = epoch
      const rng = newRng()
      const started = Date.now()
      set({ botThinking: true, botThinkStart: started, botThinkMs: botConfig.thinkingTimeMs })
      // Let the "thinking" state paint before the (synchronous) search runs.
      await new Promise((resolve) => setTimeout(resolve, 0))
      if (startedIn !== epoch) return

      const plan = planBotTurn(game, dict, botConfig, rng)
      const duration = thinkDuration(plan.candidates.length, botConfig, rng)
      set({ botThinkMs: duration })
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, Math.max(0, duration - (Date.now() - started)))
        wakeBot = () => {
          clearTimeout(timer)
          resolve()
        }
      })
      wakeBot = null
      if (startedIn !== epoch) return

      const elapsed = Math.min(botConfig.thinkingTimeMs, Date.now() - started)
      const current = get().game ?? game
      const move = decideBotMove(current, plan, botConfig, elapsed, rng)
      const result = applyMove(current, move, dict, rng)
      set({ botThinking: false, botThinkStart: null })
      if (result.ok) {
        set({ game: result.state, lastEvent: result.event })
        persistGame(result.state, get().difficulty, get().startedAt)
      }
    },
  }
})

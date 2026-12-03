import { create } from 'zustand'
import type { Difficulty } from '../bot/config'
import { decideBotMove, planBotTurn } from '../bot/search'
import { thinkDuration } from '../bot/thinking'
import type { Dictionary } from '../dictionary'
import { loadDictionary } from '../dictionary/loader'
import { LOCKED_REASON, WOOL_BALLS } from '../engine/constants'
import { clearCells, inBounds, isLocked, wordCells } from '../engine/grid'
import { mulberry32, type Rng } from '../engine/rng'
import { applyMove, createGame } from '../engine/rules'
import { bindWool } from '../engine/tiles'
import type { BaseLetter, Board, GameEvent, GameState, LockValue, Move, Placement, Tile, WordRef } from '../engine/types'
import { deserializeGame, serializeGame, type SavedGame } from './persistence'
import { botConfigFor, defaultSetup, humanCount, isHuman, sanitizeSetup, seatNames, type GameSetup } from './setup'

/** A stolen word that has been lifted off the board; its tiles must all be laid down again. */
export interface Lift {
  readonly victim: WordRef
  readonly tiles: readonly Tile[]
}

interface GameStore {
  dict: Dictionary | null
  loadError: string | null
  game: GameState | null
  /** Who plays each seat (human with a name, or a bot with a difficulty). */
  setup: GameSetup
  /** Tiles resting on the board that have not been submitted yet. */
  pending: readonly Placement[]
  lift: Lift | null
  /** Tile picked by click, waiting for a square to be clicked (the click alternative to dragging). */
  selectedTileId: number | null
  /** A wool ball just put on a square, waiting for the player to choose its letter; null when none. */
  choosingWool: { readonly tileId: number; readonly row: number; readonly col: number } | null
  /** The lock picked by click, waiting for a square (null when none is selected). */
  lockValue: LockValue | null
  message: string | null
  /** True while the "who starts" announcement is up; nobody (not even a bot) moves until it is dismissed. */
  announcing: boolean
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
  /** When the game was paused (ms since epoch); null while it runs. A paused game freezes the clock, the bot and the controls. */
  pausedAt: number | null

  init: () => Promise<void>
  /** Dismisses the "who starts" announcement and lets the first turn begin. */
  beginPlay: () => void
  /** Freezes the game (clock, bot thinking and every control) until `resume`. */
  pause: () => void
  /** Unfreezes the game, shifting the clock and the bot's think timer by the time spent paused. */
  resume: () => void
  /** Starts the same setup again (the "new game" button of the game-over dialog). */
  rematch: () => void
  /** Ends the game right now (the "סיום משחק" button); the higher score wins. */
  endGame: () => void
  /** Starts a fresh game with this setup (and remembers it); the caller navigates to the game route. */
  startGame: (setup: GameSetup) => void
  selectTile: (tileId: number | null) => void
  placeTile: (tileId: number, row: number, col: number) => boolean
  clickCell: (row: number, col: number) => boolean
  unplaceTile: (tileId: number) => void
  /** Gives the wool ball waiting on a square the chosen letter and lays it there. */
  chooseWool: (letter: BaseLetter) => void
  /** Takes the wool ball back without choosing a letter. */
  cancelWool: () => void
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
  /** Makes the bot whose turn it is decide right now with the few ideas it has had time for. */
  hurryBot: () => void
}

const SETUP_KEY = 'oti-oti:setup'
/** The key older versions used to remember the cat's difficulty; read once as the default for the new setup. */
const OLD_DIFFICULTY_KEY = 'oti-oti:difficulty'

/**
 * The setup the player used last time. Falls back to themself against a cat of the difficulty older versions
 * remembered (medium by default), also when storage is unavailable.
 */
function readSetup(): GameSetup {
  try {
    const raw = window.localStorage.getItem(SETUP_KEY)
    if (raw !== null) {
      const saved = sanitizeSetup(JSON.parse(raw))
      if (saved !== null) return saved
    }
    const old = window.localStorage.getItem(OLD_DIFFICULTY_KEY)
    if (old === 'easy' || old === 'medium' || old === 'hard') return defaultSetup(old as Difficulty)
  } catch {
    // Storage blocked or corrupt: fall back to the default.
  }
  return defaultSetup()
}

/**
 * Remembers the setup for the next visit. Storage failures are ignored.
 *
 * @param setup What the player just started a game with.
 */
function rememberSetup(setup: GameSetup): void {
  try {
    window.localStorage.setItem(SETUP_KEY, JSON.stringify(setup))
  } catch {
    // The choice just won't be remembered.
  }
}

const SAVE_KEY = 'oti-oti:save'

/**
 * Stores the game in progress so a refresh can offer "continue"; a finished game clears the save instead.
 * Storage failures are ignored: the game just won't survive a refresh.
 *
 * @param game The state to remember.
 * @param setup Who is playing each seat.
 * @param startedAt When the game began (ms since epoch), for the clock.
 */
function persistGame(game: GameState, setup: GameSetup, startedAt: number): void {
  try {
    if (game.status === 'over') window.localStorage.removeItem(SAVE_KEY)
    else window.localStorage.setItem(SAVE_KEY, serializeGame({ game, setup, startedAt }))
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
  choosingWool: null as GameStore['choosingWool'],
}

/** The board as the player sees it while a stolen word is lifted off. */
export function visibleBoard(game: GameState, lift: Lift | null): Board {
  return lift === null ? game.board : clearCells(game.board, wordCells(lift.victim))
}

/** Tiles the player to move can currently lay: their rack plus any lifted stolen tiles. */
export function handTiles(game: GameState, lift: Lift | null): readonly Tile[] {
  return [...game.players[game.turn].rack, ...(lift?.tiles ?? [])]
}

export const useGameStore = create<GameStore>((set, get) => {
  /** Whether a person (not a bot) is to move, i.e. the board and the controls are live. */
  const isMyTurn = (): boolean => {
    const { game, setup } = get()
    return game !== null && game.status === 'playing' && !get().announcing && isHuman(setup, game.turn) && get().pausedAt === null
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
    persistGame(result.state, get().setup, get().startedAt)
    return true
  }

  return {
    dict: null,
    loadError: null,
    game: null,
    setup: readSetup(),
    lastEvent: null,
    announcing: false,
    botThinking: false,
    botThinkStart: null,
    botThinkMs: 0,
    rejectCount: 0,
    startedAt: Date.now(),
    endedAt: null,
    pausedAt: null,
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
            setup: saved.setup,
          })
        } else {
          set({ dict })
        }
      } catch (error) {
        set({ loadError: error instanceof Error ? error.message : 'טעינת המילון נכשלה' })
      }
    },

    rematch: () => get().startGame(get().setup),

    beginPlay: () => set({ announcing: false }),

    pause: () => {
      const { game, pausedAt, announcing } = get()
      if (game === null || game.status !== 'playing' || announcing || pausedAt !== null) return
      set({ pausedAt: Date.now() })
    },

    resume: () => {
      const { pausedAt, startedAt, botThinkStart, game } = get()
      if (pausedAt === null || game === null) return
      const spent = Date.now() - pausedAt
      set({
        pausedAt: null,
        startedAt: startedAt + spent,
        botThinkStart: botThinkStart === null ? null : botThinkStart + spent,
      })
      persistGame(game, get().setup, get().startedAt)
    },

    endGame: () => {
      const { game } = get()
      if (game === null || game.status === 'over') return
      epoch++ // a bot turn still in flight must not land after the game is over
      const over: GameState = { ...game, status: 'over' }
      wakeBot?.()
      set({ game: over, botThinking: false, botThinkStart: null, endedAt: Date.now(), pausedAt: null, ...idle })
      persistGame(over, get().setup, get().startedAt)
    },

    startGame: (setup) => {
      epoch++
      const game = createGame(newRng(), seatNames(setup), humanCount(setup) === 2 ? WOOL_BALLS : 0)
      const startedAt = Date.now()
      wakeBot?.()
      rememberSetup(setup)
      set({ setup, game, lastEvent: null, announcing: true, botThinking: false, botThinkStart: null, startedAt, endedAt: null, pausedAt: null, ...idle })
      persistGame(game, setup, startedAt)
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
      if (tile.wild === true && tile.bound !== true) {
        // A wool ball already resting on the board keeps its letter when moved; a new one asks for a letter.
        const resting = pending.find((p) => p.tile.id === tileId)
        if (resting === undefined) {
          set({ choosingWool: { tileId, row, col }, selectedTileId: null, message: null })
          return false
        }
        set({ pending: [...pending.filter((p) => p.tile.id !== tileId), { row, col, tile: resting.tile }], selectedTileId: null, message: null })
        return true
      }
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

    chooseWool: (letter) => {
      const { game, lift, pending, choosingWool } = get()
      if (game === null || choosingWool === null) return
      const ball = handTiles(game, lift).find((t) => t.id === choosingWool.tileId)
      if (ball === undefined) return
      const { row, col } = choosingWool
      set({
        pending: [...pending.filter((p) => p.tile.id !== ball.id), { row, col, tile: bindWool(ball, letter) }],
        choosingWool: null,
        message: null,
      })
    },

    cancelWool: () => set({ choosingWool: null }),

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
      if (!game.players[game.turn].locksLeft.includes(value)) return
      set({ lockValue: value, selectedTileId: null, message: null })
    },

    placeLock: (row, col, value) => {
      const { game, pending, lift, lockValue } = get()
      const chosen = value ?? lockValue
      if (chosen === null || game === null || !isMyTurn() || pending.length > 0 || lift !== null) return false
      return send({ kind: 'lock', row, col, value: chosen })
    },

    hurryBot: () => {
      if (get().botThinking && get().pausedAt === null) wakeBot?.()
    },

    runBotTurn: async () => {
      const { game, dict, setup, botThinking, announcing } = get()
      if (game === null || dict === null || botThinking || announcing || get().pausedAt !== null) return
      if (game.status !== 'playing') return
      const botConfig = botConfigFor(setup, game.turn)
      if (botConfig === null) return // a person is to move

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
      // Polled rather than one long timeout, so pausing (which shifts `botThinkStart`) stops the clock.
      await new Promise<void>((resolve) => {
        const finish = () => {
          clearInterval(timer)
          resolve()
        }
        const timer = setInterval(() => {
          const { pausedAt, botThinkStart } = get()
          if (pausedAt === null && Date.now() - (botThinkStart ?? started) >= duration) finish()
        }, 100)
        wakeBot = finish
      })
      wakeBot = null
      if (startedIn !== epoch) return

      const elapsed = Math.min(botConfig.thinkingTimeMs, Date.now() - (get().botThinkStart ?? started))
      const current = get().game ?? game
      const move = decideBotMove(current, plan, botConfig, elapsed, rng)
      // Should a bot ever choose a move the rules refuse, it passes instead of leaving the game stuck.
      let result = applyMove(current, move, dict, rng)
      if (!result.ok) result = applyMove(current, { kind: 'pass' }, dict, rng)
      set({ botThinking: false, botThinkStart: null })
      if (result.ok) {
        set({ game: result.state, lastEvent: result.event })
        persistGame(result.state, get().setup, get().startedAt)
      }
    },
  }
})

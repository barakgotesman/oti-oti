import { create } from 'zustand'
import { DIFFICULTIES, type BotDifficultyConfig, type Difficulty } from '../bot/config'
import { chooseBotMove } from '../bot/search'
import type { Dictionary } from '../dictionary'
import { loadDictionary } from '../dictionary/loader'
import { clearCells, inBounds, wordCells } from '../engine/grid'
import { mulberry32, type Rng } from '../engine/rng'
import { applyMove, createGame } from '../engine/rules'
import type { Board, GameEvent, GameState, Move, Placement, Tile, WordRef } from '../engine/types'

export const HUMAN = 0
export const BOT = 1

/** A stolen word that has been lifted off the board; its tiles must all be laid down again. */
export interface Lift {
  readonly victim: WordRef
  readonly tiles: readonly Tile[]
}

export type Screen = 'menu' | 'game'

interface GameStore {
  screen: Screen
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
  message: string | null
  /** Bumps on every illegal submit, so the UI can replay the "no" feedback. */
  rejectCount: number
  /** The last move played, so the UI can celebrate it. Changes identity on every move. */
  lastEvent: GameEvent | null
  botThinking: boolean
  /** When the current game began (ms since epoch), for the on-screen clock. */
  startedAt: number
  /** When the game ended (ms since epoch), freezing the clock; null while it is still running. */
  endedAt: number | null

  init: () => Promise<void>
  newGame: () => void
  /** Ends the game right now (the "סיום משחק" button); the higher score wins. */
  endGame: () => void
  /** Starts a fresh game and leaves the menu. */
  startGame: () => void
  /** Back to the main menu; a game in progress stays available as "continue". */
  showMenu: () => void
  resumeGame: () => void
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
  runBotTurn: () => Promise<void>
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

/** Bumped on every new game so a stale bot turn can't land in a fresh game. */
let epoch = 0
const newRng = (): Rng => mulberry32((Date.now() ^ (Math.random() * 0xffffffff)) >>> 0)

const idle = { pending: [] as readonly Placement[], lift: null as Lift | null, selectedTileId: null, message: null }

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
    return true
  }

  return {
    screen: 'menu',
    dict: null,
    loadError: null,
    game: null,
    difficulty: readDifficulty(),
    botConfig: DIFFICULTIES[readDifficulty()],
    lastEvent: null,
    botThinking: false,
    rejectCount: 0,
    startedAt: Date.now(),
    endedAt: null,
    ...idle,

    init: async () => {
      if (get().dict !== null) return
      try {
        set({ dict: await loadDictionary() })
      } catch (error) {
        set({ loadError: error instanceof Error ? error.message : 'טעינת המילון נכשלה' })
      }
    },

    newGame: () => {
      epoch++
      set({
        game: createGame(newRng()),
        lastEvent: null,
        botThinking: false,
        startedAt: Date.now(),
        endedAt: null,
        ...idle,
      })
    },

    endGame: () => {
      const { game } = get()
      if (game === null || game.status === 'over') return
      epoch++ // a bot turn still in flight must not land after the game is over
      set({ game: { ...game, status: 'over' }, botThinking: false, endedAt: Date.now(), ...idle })
    },

    startGame: () => {
      get().newGame()
      set({ screen: 'game' })
    },

    showMenu: () => set({ screen: 'menu' }),

    resumeGame: () => set({ screen: 'game' }),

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

    runBotTurn: async () => {
      const { game, dict, botConfig, botThinking } = get()
      if (game === null || dict === null || botThinking) return
      if (game.status !== 'playing' || game.turn !== BOT) return

      const startedIn = epoch
      set({ botThinking: true })
      await new Promise((resolve) => setTimeout(resolve, botConfig.thinkingDelayMs))
      if (startedIn !== epoch) return

      const current = get().game ?? game
      const rng = newRng()
      const move = chooseBotMove(current, dict, botConfig, rng)
      const result = applyMove(current, move, dict, rng)
      set({ botThinking: false })
      if (result.ok) set({ game: result.state, lastEvent: result.event })
    },
  }
})

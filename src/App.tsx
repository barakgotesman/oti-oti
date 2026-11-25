import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { useEffect, useMemo, useRef, useState } from 'react'
import { SfxProvider, useAudioStore, useSfx } from './audio/sfx'
import { DIFFICULTY_LABELS, type Difficulty } from './bot/config'
import { Board } from './components/Board'
import { CreditsDialog, SOURCE_URL } from './components/Credits'
import { LoadingScreen, MainMenu } from './components/MainMenu'
import { Logo, Scoreboard, Sidebar } from './components/Panels'
import { Rack } from './components/Rack'
import { TileView } from './components/Tile'
import { RACK_SIZE } from './engine/constants'
import { cellKey, finalLetterCells, inBounds, stealableWords, wordCells } from './engine/grid'
import { previewMove } from './engine/preview'
import type { Tile, WordRef } from './engine/types'
import { BOT, HUMAN, handTiles, useGameStore, visibleBoard } from './store/gameStore'

export default function App() {
  return (
    <SfxProvider>
      <Game />
    </SfxProvider>
  )
}

function Game() {
  const store = useGameStore()
  const { game, dict, pending, lift, lastEvent, rejectCount } = store
  const play = useSfx()
  const muted = useAudioStore((s) => s.muted)
  const toggleMuted = useAudioStore((s) => s.toggleMuted)
  const [dragging, setDragging] = useState<Tile | null>(null)
  const [shaking, setShaking] = useState(false)
  const [showCredits, setShowCredits] = useState(false)

  useEffect(() => {
    void store.init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the loading screen up long enough to see the logo's jump sequence, even if the dictionary is quick.
  const [splashDone, setSplashDone] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), 2200)
    return () => clearTimeout(timer)
  }, [])

  const turn = game?.turn
  const status = game?.status
  useEffect(() => {
    if (status === 'playing' && turn === BOT) {
      play('turn')
      void store.runBotTurn()
    }
    if (status === 'over') play('end')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, status])

  // Sound + celebration for every move that lands on the board.
  const lastSeen = useRef(lastEvent)
  useEffect(() => {
    if (lastEvent === null || lastEvent === lastSeen.current) return
    lastSeen.current = lastEvent
    if (lastEvent.kind === 'steal') play('steal')
    else if (lastEvent.kind === 'play') play('play')
    if (lastEvent.potWon > 0) setTimeout(() => play('pot'), 250)
    else if (lastEvent.premiumCells.length > 0) setTimeout(() => play('chime'), 150)
  }, [lastEvent, play])

  useEffect(() => {
    if (rejectCount === 0) return
    play('buzz')
    setShaking(true)
    const timer = setTimeout(() => setShaking(false), 320)
    return () => clearTimeout(timer)
  }, [rejectCount, play])

  const preview = useMemo(
    () => (game && dict ? previewMove(game, pending, lift?.victim ?? null, dict) : ({ status: 'empty' } as const)),
    [game, dict, pending, lift],
  )

  // Enter plays, Escape takes everything back.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const state = useGameStore.getState()
      if (event.key === 'Enter') state.submit()
      else if (event.key === 'Escape') state.recall()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  if (store.loadError) return <MainMenu />
  if (!splashDone || !dict) return <LoadingScreen />
  if (store.screen === 'menu' || !game) return <MainMenu />


  const board = visibleBoard(game, lift)
  const hand = handTiles(game, lift)
  const pendingIds = new Set(pending.map((p) => p.tile.id))
  const tray = hand.filter((t) => !pendingIds.has(t.id))
  const liftedIds = new Set(lift?.tiles.map((t) => t.id) ?? [])
  const myTurn = game.turn === HUMAN && game.status === 'playing'
  const pendingCells = new Set(pending.map((p) => cellKey(p.row, p.col)))

  const finalCells = finalLetterCells(
    (row, col) => inBounds(row, col) && (board[row][col] !== null || pendingCells.has(cellKey(row, col))),
  )

  const stealable = new Map<string, WordRef>()
  if (myTurn && lift === null && pending.length === 0) {
    for (const word of stealableWords(game.board, HUMAN)) {
      for (const cell of wordCells(word)) stealable.set(cellKey(cell.row, cell.col), word)
    }
  }

  const toKeys = (cells: readonly { row: number; col: number }[] | undefined) =>
    new Set((cells ?? []).map((c) => cellKey(c.row, c.col)))

  const onDragStart = (event: DragStartEvent) => {
    const tileId = event.active.data.current?.tileId as number | undefined
    setDragging(hand.find((t) => t.id === tileId) ?? null)
    play('pickup')
  }

  const onDragEnd = (event: DragEndEvent) => {
    setDragging(null)
    const tileId = event.active.data.current?.tileId as number | undefined
    const over = event.over
    if (tileId === undefined || over === null) return
    if (over.id === 'tray') {
      store.unplaceTile(tileId)
      return
    }
    const target = over.data.current as { row: number; col: number } | undefined
    if (target && store.placeTile(tileId, target.row, target.col)) play('snap')
  }

  const onCellClick = (row: number, col: number) => {
    if (store.clickCell(row, col)) play('snap')
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragging(null)}
    >
      <main className="mx-auto max-w-[1700px] p-4">
        <header className="win">
          <div className="flex items-center justify-between gap-4 px-4 py-2">
            <div className="flex items-center gap-6">
              <Logo />
              <p className="hidden font-display text-lg text-gold lg:block">בונים מילים, צוברים בונוס, גונבים מילים.</p>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-sm">
                <span>בוט:</span>
                <select
                  className="btn btn--grey"
                  value={store.difficulty}
                  onChange={(event) => store.setDifficulty(event.target.value as Difficulty)}
                  aria-label="רמת קושי של הבוט"
                >
                  {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((level) => (
                    <option key={level} value={level}>
                      {DIFFICULTY_LABELS[level]}
                    </option>
                  ))}
                </select>
              </label>
              <button className="btn btn--grey" onClick={toggleMuted} aria-pressed={muted}>
                {muted ? '🔇 צליל כבוי' : '🔊 צליל'}
              </button>
              <button className="btn" onClick={store.newGame}>
                משחק חדש
              </button>
              <button className="btn btn--grey" onClick={store.showMenu}>
                תפריט ראשי
              </button>
            </div>
          </div>
          <div className="hazard" />
        </header>

        <footer className="mt-5 text-center text-xs text-white/80 [text-shadow:1px_1px_0_#000]">
          בהשראת "בונוס" (מטח, 1993) ·{' '}
          <button className="underline" onClick={() => setShowCredits(true)}>
            קרדיטים ורישיונות
          </button>{' '}
          ·{' '}
          <a className="underline" href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
            קוד המקור
          </a>
        </footer>

        <div className="mt-5 grid items-start justify-center gap-5 xl:grid-cols-[250px_auto_290px]">
          <Scoreboard game={game} botThinking={store.botThinking} />

          <div className="flex min-w-0 flex-col gap-5">
            <Board
              board={board}
              pending={pending}
              pendingOk={preview.status === 'valid'}
              finalCells={finalCells}
              stealable={stealable}
              firedCells={toKeys(lastEvent?.premiumCells)}
              lastPlaced={toKeys(lastEvent?.placed)}
              interactive={myTurn}
              onCellClick={onCellClick}
              onPendingClick={store.unplaceTile}
              onSteal={store.liftWord}
            />
            <Rack
              tiles={tray}
              liftedIds={liftedIds}
              selectedTileId={store.selectedTileId}
              preview={preview}
              stealing={lift !== null}
              myTurn={myTurn}
              hasPending={pending.length > 0}
              canExchange={game.bag.length >= RACK_SIZE}
              shaking={shaking}
              onSelect={store.selectTile}
              onSubmit={store.submit}
              onRecall={store.recall}
              onExchange={store.exchange}
              onPass={store.pass}
            />
          </div>

          <Sidebar log={game.log} />
        </div>
      </main>

      {showCredits && <CreditsDialog onClose={() => setShowCredits(false)} />}

      <DragOverlay dropAnimation={null}>
        {dragging && (
          <TileView tile={dragging} tone={liftedIds.has(dragging.id) ? 'lifted' : 'rack'} className="tile--overlay" />
        )}
      </DragOverlay>

      {game.status === 'over' && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/70">
          <div className="win max-w-md text-center">
            <div className="win__title">
              <span>המשחק נגמר</span>
            </div>
            <div className="win__body flex flex-col items-center gap-4 py-6">
              <h2 className="font-display text-4xl text-gold">
                {game.players[0].score === game.players[1].score
                  ? 'תיקו!'
                  : game.players[0].score > game.players[1].score
                    ? 'ניצחת! 🎉'
                    : 'הבוט ניצח הפעם'}
              </h2>
              <p className="text-xl">
                {game.players[0].name} {game.players[0].score} · {game.players[1].name} {game.players[1].score}
              </p>
              <button className="btn btn--go" onClick={store.newGame}>
                משחק חדש
              </button>
              <button className="btn btn--grey" onClick={store.showMenu}>
                תפריט ראשי
              </button>
            </div>
          </div>
        </div>
      )}
    </DndContext>
  )
}

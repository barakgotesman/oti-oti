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
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router'
import { MusicPlayer } from './audio/music'
import { SfxProvider, useAudioStore, useSfx } from './audio/sfx'
import { Board } from './components/Board'
import { CreditsDialog } from './components/Credits'
import { InfoDialog, LettersDialog, StatsTable } from './components/Dialogs'
import { PlayerPanel, TopBar } from './components/Hud'
import { Mascot, type MascotMood } from './components/Mascot'
import { HowToPlay } from './components/HowToPlay'
import { LoadingScreen, MainMenu } from './components/MainMenu'
import { Rack } from './components/Rack'
import { TileView } from './components/Tile'
import { RACK_SIZE } from './engine/constants'
import { cellKey, finalLetterCells, inBounds, stealableWords, wordCells } from './engine/grid'
import { previewMove } from './engine/preview'
import { computeStats } from './engine/stats'
import type { Tile, WordRef } from './engine/types'
import { BOT, HUMAN, handTiles, useGameStore, visibleBoard } from './store/gameStore'

const HELP_SEEN_KEY = 'oti-oti:help-seen'

/**
 * Root component: provides sound and music to the whole app and sets up the routes.
 */
export default function App() {
  return (
    <SfxProvider>
      <MusicPlayer />
      <BrowserRouter>
        <Root />
      </BrowserRouter>
    </SfxProvider>
  )
}

/**
 * Starts loading the dictionary (and any saved game) behind the splash screen, then serves the routes:
 * `/` main menu, `/game` the board, `/how-to-play` the guide. Unknown paths go back to the menu.
 */
function Root() {
  const loadError = useGameStore((s) => s.loadError)

  useEffect(() => {
    void useGameStore.getState().init()
  }, [])

  // Keep the loading screen up long enough to see the logo's jump sequence, even if the dictionary is quick.
  const [splashDone, setSplashDone] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), 2200)
    return () => clearTimeout(timer)
  }, [])

  if (loadError) return <MainMenu />
  // The menu doesn't need the dictionary until a game starts (its new-game key shows "loading" until then).
  if (!splashDone) return <LoadingScreen />
  return (
    <Routes>
      <Route path="/" element={<MainMenu />} />
      <Route path="/game" element={<GameScreen />} />
      <Route path="/how-to-play" element={<HowToPlay />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

/**
 * The game board screen (`/game`): drag-and-drop play, the bot's turns, sounds and dialogs.
 * Sends the player back to the menu if there is no game to show (for example a direct visit with no save).
 */
function GameScreen() {
  const store = useGameStore()
  const { game, dict, pending, lift, lastEvent, rejectCount } = store
  const play = useSfx()
  const muted = useAudioStore((s) => s.muted)
  const toggleMuted = useAudioStore((s) => s.toggleMuted)
  /** The tile being dragged and its on-screen size, so the floating copy matches the original exactly. */
  const [dragging, setDragging] = useState<{ tile: Tile; size: number } | null>(null)
  const [shaking, setShaking] = useState(false)
  const [dialog, setDialog] = useState<'letters' | 'info' | 'credits' | null>(null)

  const navigate = useNavigate()

  // First time in a game: show how to play once, then remember it was seen.
  const hasGame = game !== null
  useEffect(() => {
    if (!hasGame) return
    try {
      if (window.localStorage.getItem(HELP_SEEN_KEY) !== null) return
      window.localStorage.setItem(HELP_SEEN_KEY, '1')
    } catch {
      return // Storage blocked: skip rather than nag on every game.
    }
    navigate('/how-to-play', { state: { from: 'game' }, replace: true })
  }, [hasGame, navigate])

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

  // Enter ends the turn (submits the tiles on the board), Escape takes everything back.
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

  if (!dict) return <LoadingScreen />
  if (!game) return <Navigate to="/" replace />

  const board = visibleBoard(game, lift)
  const hand = handTiles(game, lift)
  const pendingIds = new Set(pending.map((p) => p.tile.id))
  const tray = hand.filter((t) => !pendingIds.has(t.id))
  const liftedIds = new Set(lift?.tiles.map((t) => t.id) ?? [])
  const myTurn = game.turn === HUMAN && game.status === 'playing'
  const me = game.players[HUMAN]
  const bot = game.players[BOT]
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
    const tile = hand.find((t) => t.id === tileId)
    // The overlay lives outside .game, so it can't use the --cell/--tile variables: pass the measured size.
    const grabbed = (event.activatorEvent.target as HTMLElement | null)?.closest('.tile')
    const size = grabbed?.getBoundingClientRect().width ?? event.active.rect.current.initial?.width ?? 48
    setDragging(tile ? { tile, size } : null)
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

  const stealing = lift !== null
  const botRackCount = game.players[BOT].rack.length

  // The cat is the bot's face: it reacts to what just happened.
  const botMood: MascotMood = store.botThinking
    ? 'thinking'
    : lastEvent?.kind === 'steal' && lastEvent.player === BOT
      ? 'cheer'
      : lastEvent?.kind === 'steal' && lastEvent.player === HUMAN
        ? 'sad'
        : 'happy'
  const humanLeads = me.score > bot.score
  const gameOverMood: MascotMood = me.score === bot.score ? 'wink' : humanLeads ? 'sad' : 'cheer'

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragging(null)}
    >
      <main className="game">
        <TopBar
          pot={game.pot}
          moves={game.turnNumber - 1}
          startedAt={store.startedAt}
          endedAt={store.endedAt}
          muted={muted}
          myTurn={myTurn}
          canExchange={game.bag.length >= RACK_SIZE}
          onToggleMuted={toggleMuted}
          onMenu={() => navigate('/')}
          onExchange={store.exchange}
          onLetters={() => setDialog('letters')}
          onInfo={() => setDialog('info')}
          onEndGame={store.endGame}
        />

        {/* Like the original: your panel (with your tiles) on the right, the bot's on the left, the board in the middle. */}
        <div className="game__body">
          <PlayerPanel title="שחקן א׳ · אתה" score={me.score} active={myTurn} wide>
            <Rack
              tiles={tray}
              liftedIds={liftedIds}
              selectedTileId={store.selectedTileId}
              preview={preview}
              stealing={stealing}
              myTurn={myTurn}
              hasPending={pending.length > 0}
              shaking={shaking}
              onSelect={store.selectTile}
              onSubmit={store.submit}
              onRecall={store.recall}
              onPass={store.pass}
            />
          </PlayerPanel>

          <section className="game__center">
            <Board
              board={board}
              layout={game.layout}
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
          </section>

          <PlayerPanel title="שחקן ב׳ · חתולי" score={bot.score} active={!myTurn && game.status === 'playing'}>
            <Mascot crop="head" size={70} mood={botMood} title="חתול הליצן, היריב שלך" />
            <div className="pp__backs" aria-label={`${botRackCount} אותיות במחסן של חתולי`}>
              {Array.from({ length: botRackCount }, (_, i) => (
                <div key={i} className="tile tile--back" />
              ))}
            </div>
            <p className={`pp__hint ${store.botThinking ? 'animate-pulse' : ''}`}>
              {store.botThinking ? 'חושב…' : `${botRackCount} אותיות`}
            </p>
            <div className="pp__stat">
              <span>בשקית</span>
              <strong>{game.bag.length}</strong>
            </div>
          </PlayerPanel>
        </div>
      </main>

      {dialog === 'letters' && <LettersDialog onClose={() => setDialog(null)} />}
      {dialog === 'info' && (
        <InfoDialog
          log={game.log}
          onClose={() => setDialog(null)}
          onCredits={() => setDialog('credits')}
          onHowTo={() => {
            setDialog(null)
            navigate('/how-to-play', { state: { from: 'game' } })
          }}
        />
      )}
      {dialog === 'credits' && <CreditsDialog onClose={() => setDialog(null)} />}

      <DragOverlay dropAnimation={null}>
        {dragging && (
          <TileView
            tile={dragging.tile}
            tone={liftedIds.has(dragging.tile.id) ? 'lifted' : 'rack'}
            className="tile--overlay"
            style={{ ['--tile' as string]: `${dragging.size}px` }}
          />
        )}
      </DragOverlay>

      {game.status === 'over' && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/70">
          <div className="win max-w-md text-center">
            <div className="win__title">
              <span>המשחק נגמר</span>
            </div>
            <div className="win__body flex flex-col items-center gap-4 py-6">
              <Mascot size={120} mood={gameOverMood} />
              <h2 className="font-display text-4xl text-gold">
                {game.players[0].score === game.players[1].score
                  ? 'תיקו!'
                  : game.players[0].score > game.players[1].score
                    ? 'ניצחת! 🎉'
                    : 'חתולי ניצח הפעם'}
              </h2>
              <p className="text-xl">
                {game.players[0].name} {game.players[0].score} · {game.players[1].name} {game.players[1].score}
              </p>
              <StatsTable names={[game.players[0].name, game.players[1].name]} stats={computeStats(game)} />
              <button className="btn btn--go" onClick={store.newGame}>
                משחק חדש
              </button>
              <button className="btn btn--grey" onClick={() => navigate('/')}>
                תפריט ראשי
              </button>
            </div>
          </div>
        </div>
      )}
    </DndContext>
  )
}

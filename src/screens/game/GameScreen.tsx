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
import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useAudioStore, useSfx } from '../../audio/sfx'
import { DIFFICULTY_LABELS } from '../../bot/config'
import type { Dictionary } from '../../dictionary'
import { RACK_SIZE } from '../../engine/constants'
import { cellKey } from '../../engine/grid'
import type { GameState, LockValue, PlayerId, Tile } from '../../engine/types'
import { useGameStore } from '../../store/gameStore'
import { humanCount } from '../../store/setup'
import { CreditsDialog } from '../../ui/CreditsDialog'
import { LockIcon } from '../../ui/LockIcon'
import { TileView } from '../../ui/Tile'
import { Board } from './Board'
import { BotPanel } from './BotPanel'
import { AfterTurnDialog } from './dialogs/AfterTurnDialog'
import { InfoDialog } from './dialogs/InfoDialog'
import { PauseDialog } from './dialogs/PauseDialog'
import { StartDialog } from './dialogs/StartDialog'
import { LettersDialog } from './dialogs/LettersDialog'
import { WoolDialog } from './dialogs/WoolDialog'
import { GameOverDialog } from './GameOverDialog'
import { PlayerPanel } from './hud/PlayerPanel'
import { TopBar } from './hud/TopBar'
import { Rack } from './Rack'
import { useBoardDerived } from './useBoardDerived'
import { useAfterTurn } from './useAfterTurn'
import { useBotMood } from './useBotMood'
import { useGameEffects } from './useGameEffects'
import './game.css'

/** Stands in for the lifted tiles of a seat that is not the one to move. */
const NO_TILES: ReadonlySet<number> = new Set()

/**
 * The game board screen (`/game`): drag-and-drop play, the bot's turns, sounds and dialogs.
 * Sends the player back to the menu if there is no game to show (for example a direct visit with no save).
 */
export function GameScreen() {
  const { game, dict } = useGameStore()
  const { shaking } = useGameEffects()
  if (!dict) return null // The route waits for the dictionary before it renders this screen.
  if (!game) return <Navigate to="/" replace />
  return <GameLayout game={game} dict={dict} shaking={shaking} />
}

interface GameLayoutProps {
  game: GameState
  dict: Dictionary
  shaking: boolean
}

/**
 * The laid-out game: top bar, a panel for each seat (a person with a rack, or a bot), the board, dialogs and the drag overlay.
 *
 * @param props.shaking True briefly after a rejected move, to shake the rack.
 */
function GameLayout({ game, dict, shaking }: GameLayoutProps) {
  const store = useGameStore()
  const { pending, lift, lastEvent } = store
  const play = useSfx()
  const muted = useAudioStore((s) => s.muted)
  const toggleMuted = useAudioStore((s) => s.toggleMuted)
  const setGamePaused = useAudioStore((s) => s.setGamePaused)
  const paused = useGameStore((s) => s.pausedAt !== null)
  // The soundtrack is silent while the game is paused, and never left silenced when the screen closes.
  useEffect(() => {
    setGamePaused(paused)
    return () => setGamePaused(false)
  }, [paused, setGamePaused])
  const navigate = useNavigate()
  /** The tile being dragged and its on-screen size, so the floating copy matches the original exactly. */
  const [dragging, setDragging] = useState<{ tile: Tile; size: number } | null>(null)
  /** The lock being dragged (its value and on-screen size), shown as a floating copy like a tile. */
  const [draggingLock, setDraggingLock] = useState<{ value: LockValue; size: number } | null>(null)
  const [dialog, setDialog] = useState<'letters' | 'info' | 'credits' | null>(null)

  const { setup } = store
  const { preview, board, hand, tray, liftedIds, myTurn, stealable, locks } = useBoardDerived(
    game,
    dict,
    pending,
    lift,
    setup,
  )
  /** A wool ball put on a square (by drag or click) opens the letter picker, and the cat meows. */
  const choosing = store.choosingWool !== null
  useEffect(() => {
    if (choosing) play('meow')
  }, [choosing, play])
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const names = [game.players[0].name, game.players[1].name] as const
  const bothBots = humanCount(setup) === 0

  const toKeys = (cells: readonly { row: number; col: number }[] | undefined) =>
    new Set((cells ?? []).map((c) => cellKey(c.row, c.col)))

  const onDragStart = (event: DragStartEvent) => {
    const tileId = event.active.data.current?.tileId as number | undefined
    const lockValue = event.active.data.current?.lockValue as LockValue | undefined
    const tile = hand.find((t) => t.id === tileId)
    // The overlay lives outside .game, so it can't use the --cell/--tile variables: pass the measured size.
    const grabbed = (event.activatorEvent.target as HTMLElement | null)?.closest('.tile, .lock-token')
    const size = grabbed?.getBoundingClientRect().width ?? event.active.rect.current.initial?.width ?? 48
    setDragging(tile ? { tile, size } : null)
    setDraggingLock(lockValue === undefined ? null : { value: lockValue, size })
    play('pickup')
  }

  const onDragEnd = (event: DragEndEvent) => {
    setDragging(null)
    setDraggingLock(null)
    const lockValue = event.active.data.current?.lockValue as LockValue | undefined
    if (lockValue !== undefined) {
      const square = event.over?.data.current as { row: number; col: number } | undefined
      if (square) store.placeLock(square.row, square.col, lockValue)
      return
    }
    const tileId = event.active.data.current?.tileId as number | undefined
    const over = event.over
    if (tileId === undefined || over === null) return
    if (String(over.id).startsWith('tray')) {
      store.unplaceTile(tileId)
      return
    }
    const target = over.data.current as { row: number; col: number } | undefined
    if (target && store.placeTile(tileId, target.row, target.col)) play('snap')
  }

  const onCellClick = (row: number, col: number) => {
    if (store.lockValue !== null) store.placeLock(row, col)
    else if (store.clickCell(row, col)) play('snap')
  }

  // Each cat is a bot's face: it reacts to what just happened, then settles back down.
  const mood0 = useBotMood(lastEvent, store.botThinking && game.turn === 0, 0)
  const mood1 = useBotMood(lastEvent, store.botThinking && game.turn === 1, 1)
  const afterTurn = useAfterTurn(lastEvent)

  /**
   * One seat's side panel: a bot gets the cat with its rack in plain sight, a person gets their rack, which is
   * live (draggable, with the end-turn buttons) only while it is their turn.
   */
  const seatPanel = (seat: PlayerId) => {
    const player = game.players[seat]
    const title = `${seat === 0 ? 'שחקן א׳' : 'שחקן ב׳'} · ${player.name}`
    const active = game.status === 'playing' && game.turn === seat
    const seatSetup = setup[seat]
    if (seatSetup.kind === 'bot') {
      return (
        <BotPanel
          title={title}
          name={player.name}
          level={DIFFICULTY_LABELS[seatSetup.difficulty]}
          score={player.score}
          active={active}
          mood={seat === 0 ? mood0 : mood1}
          altColor={bothBots && seat === 1}
          thinking={store.botThinking && game.turn === seat}
          thinkStart={store.botThinkStart}
          thinkMs={store.botThinkMs}
          onHurry={store.hurryBot}
          rack={player.rack}
          locksLeft={player.locksLeft}
        />
      )
    }
    return (
      <PlayerPanel title={title} score={player.score} active={active} wide>
        <Rack
          seat={seat}
          waitText={`התור של ${game.players[game.turn].name}…`}
          tiles={active ? tray : player.rack}
          liftedIds={active ? liftedIds : NO_TILES}
          selectedTileId={active ? store.selectedTileId : null}
          preview={preview}
          stealing={active && lift !== null}
          myTurn={active}
          hasPending={active && pending.length > 0}
          shaking={shaking && active}
          locksLeft={player.locksLeft}
          lockValue={active ? store.lockValue : null}
          onSelect={store.selectTile}
          onSubmit={store.submit}
          onRecall={store.recall}
          onPass={store.pass}
          onSelectLock={store.selectLock}
        />
      </PlayerPanel>
    )
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setDragging(null)
        setDraggingLock(null)
      }}
    >
      <main className="game">
        <TopBar
          pot={game.pot}
          moves={game.turnNumber - 1}
          bagCount={game.bag.length}
          startedAt={store.startedAt}
          endedAt={store.endedAt ?? store.pausedAt}
          muted={muted}
          myTurn={myTurn}
          canExchange={game.bag.length >= RACK_SIZE}
          onToggleMuted={toggleMuted}
          onMenu={() => navigate('/')}
          onExchange={store.exchange}
          onPause={store.pause}
          canPause={game.status === 'playing' && !store.announcing}
          onLetters={() => setDialog('letters')}
          onInfo={() => setDialog('info')}
          onEndGame={store.endGame}
        />

        {/* Like the original: the first player's panel on the right, the second player's on the left, the board in the middle. */}
        <div className="game__body">
          {seatPanel(0)}

          <section className="game__center">
            <Board
              board={board}
              layout={game.layout}
              pending={pending}
              pendingOk={preview.status === 'valid'}
              stealable={stealable}
              firedCells={toKeys(lastEvent?.premiumCells)}
              lastPlaced={toKeys(lastEvent?.placed)}
              interactive={myTurn}
              locks={locks}
              onCellClick={onCellClick}
              onPendingClick={store.unplaceTile}
              onSteal={store.liftWord}
            />
          </section>

          {seatPanel(1)}
          {afterTurn.event !== null && game.status === 'playing' && (
            <AfterTurnDialog event={afterTurn.event} setup={setup} onContinue={afterTurn.dismiss} />
          )}
        </div>
      </main>

      {store.pausedAt !== null && <PauseDialog onResume={store.resume} />}
      {store.announcing && game.status === 'playing' && <StartDialog setup={setup} onStart={store.beginPlay} />}
      {store.choosingWool !== null && <WoolDialog onChoose={store.chooseWool} onCancel={store.cancelWool} />}
      {dialog === 'letters' && <LettersDialog onClose={() => setDialog(null)} />}
      {dialog === 'info' && (
        <InfoDialog
          log={game.log}
          names={names}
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
        {draggingLock && (
          <LockIcon
            value={draggingLock.value}
            className="lock-icon--overlay"
            style={{ ['--tile' as string]: `${draggingLock.size}px` }}
          />
        )}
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
        <GameOverDialog game={game} setup={setup} onNewGame={store.rematch} onMenu={() => navigate('/')} />
      )}
    </DndContext>
  )
}

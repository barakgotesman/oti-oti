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
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useAudioStore, useSfx } from '../../audio/sfx'
import type { Dictionary } from '../../dictionary'
import { RACK_SIZE } from '../../engine/constants'
import { cellKey } from '../../engine/grid'
import type { GameState, LockValue, Tile } from '../../engine/types'
import { BOT, HUMAN, useGameStore } from '../../store/gameStore'
import { CreditsDialog } from '../../ui/CreditsDialog'
import { LockIcon } from '../../ui/LockIcon'
import { TileView } from '../../ui/Tile'
import { Board } from './Board'
import { BotPanel } from './BotPanel'
import { AfterTurnDialog } from './dialogs/AfterTurnDialog'
import { InfoDialog } from './dialogs/InfoDialog'
import { LettersDialog } from './dialogs/LettersDialog'
import { GameOverDialog } from './GameOverDialog'
import { PlayerPanel } from './hud/PlayerPanel'
import { TopBar } from './hud/TopBar'
import { Rack } from './Rack'
import { useBoardDerived } from './useBoardDerived'
import { useAfterTurn } from './useAfterTurn'
import { useBotMood } from './useBotMood'
import { useGameEffects } from './useGameEffects'
import './game.css'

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
 * The laid-out game: top bar, both player panels, the board, dialogs and the drag overlay.
 *
 * @param props.shaking True briefly after a rejected move, to shake the rack.
 */
function GameLayout({ game, dict, shaking }: GameLayoutProps) {
  const store = useGameStore()
  const { pending, lift, lastEvent } = store
  const play = useSfx()
  const muted = useAudioStore((s) => s.muted)
  const toggleMuted = useAudioStore((s) => s.toggleMuted)
  const navigate = useNavigate()
  /** The tile being dragged and its on-screen size, so the floating copy matches the original exactly. */
  const [dragging, setDragging] = useState<{ tile: Tile; size: number } | null>(null)
  /** The lock being dragged (its value and on-screen size), shown as a floating copy like a tile. */
  const [draggingLock, setDraggingLock] = useState<{ value: LockValue; size: number } | null>(null)
  const [dialog, setDialog] = useState<'letters' | 'info' | 'credits' | null>(null)

  const { preview, board, hand, tray, liftedIds, myTurn, stealable, locks } = useBoardDerived(
    game,
    dict,
    pending,
    lift,
  )
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const me = game.players[HUMAN]
  const bot = game.players[BOT]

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
    if (over.id === 'tray') {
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

  // The cat is the bot's face: it reacts to what just happened, then settles back down.
  const botMood = useBotMood(lastEvent, store.botThinking)
  const afterTurn = useAfterTurn(lastEvent)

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
              stealing={lift !== null}
              myTurn={myTurn}
              hasPending={pending.length > 0}
              shaking={shaking}
              locksLeft={me.locksLeft}
              lockValue={store.lockValue}
              onSelect={store.selectTile}
              onSubmit={store.submit}
              onRecall={store.recall}
              onPass={store.pass}
              onSelectLock={store.selectLock}
            />
          </PlayerPanel>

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

          <BotPanel
            score={bot.score}
            active={!myTurn && game.status === 'playing'}
            mood={botMood}
            thinking={store.botThinking}
            thinkStart={store.botThinkStart}
            thinkMs={store.botThinkMs}
            onHurry={store.hurryBot}
            rackCount={bot.rack.length}
            locksLeft={bot.locksLeft}
          />
          {afterTurn.event !== null && game.status === 'playing' && (
            <AfterTurnDialog event={afterTurn.event} onContinue={afterTurn.dismiss} />
          )}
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
        <GameOverDialog game={game} onNewGame={store.newGame} onMenu={() => navigate('/')} />
      )}
    </DndContext>
  )
}

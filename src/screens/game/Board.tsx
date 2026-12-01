import { useDroppable } from '@dnd-kit/core'
import { useMemo, useState } from 'react'
import { GRID_SIZE, isPedestal, isPlayable, premiumAt } from '../../engine/constants'
import { cellKey, wordCells } from '../../engine/grid'
import type { Board as BoardModel, BoardLayout, BoardTile, Lock, Placement, WordRef } from '../../engine/types'
import { PREMIUM_TIPS } from '../../ui/premiums'
import { LockIcon } from '../../ui/LockIcon'
import { PixelIcon } from '../../ui/PixelIcon'
import { DraggableTile, TileView } from '../../ui/Tile'

interface BoardProps {
  board: BoardModel
  /** This game's randomly drawn bonus pedestals. */
  layout: BoardLayout
  pending: readonly Placement[]
  /** Whether the tiles resting on the board form a legal move right now. */
  pendingOk: boolean
  finalCells: ReadonlySet<string>
  /** cellKey -> the stealable word that cell belongs to. */
  stealable: ReadonlyMap<string, WordRef>
  firedCells: ReadonlySet<string>
  lastPlaced: ReadonlySet<string>
  interactive: boolean
  /** cellKey -> the lock on that tile, for every active lock. */
  locks: ReadonlyMap<string, Lock>
  onCellClick: (row: number, col: number) => void
  onPendingClick: (tileId: number) => void
  onSteal: (word: WordRef) => void
}

interface CellProps {
  layout: BoardLayout
  row: number
  col: number
  boardTile: BoardTile | null
  pending: Placement | undefined
  pendingOk: boolean
  final: boolean
  steal: WordRef | undefined
  hot: boolean
  fired: boolean
  last: boolean
  interactive: boolean
  lock: Lock | undefined
  onCellClick: BoardProps['onCellClick']
  onPendingClick: BoardProps['onPendingClick']
  onSteal: BoardProps['onSteal']
  onHover: (word: WordRef | null) => void
}

/**
 * One square of the board: a drop target that shows its bonus icon (with a tooltip), a placed tile,
 * or a tile resting there before the move is submitted.
 */
function BoardCell(props: CellProps) {
  const { layout, row, col, boardTile, pending, final, steal, hot, lock } = props
  const premium = premiumAt(layout, row, col)
  const occupied = boardTile !== null
  const { setNodeRef, isOver } = useDroppable({ id: `cell-${row}-${col}`, data: { row, col }, disabled: occupied || lock !== undefined })

  // The tooltip names the bonus while its icon is still showing; it opens below near the top edge and
  // hugs the side near the left/right edges so it never gets clipped.
  const tip = !occupied && !pending && !lock && premium ? PREMIUM_TIPS[premium] : undefined
  const tipY = row <= 2 ? 'below' : 'above'
  const tipX = col <= 2 ? 'start' : col >= GRID_SIZE - 3 ? 'end' : 'mid'

  const classes = [
    'cell',
    isPedestal(layout, row, col) ? 'cell--pedestal' : premium ? `cell--${premium.toLowerCase()}` : '',
    isOver && !occupied ? 'cell--over' : '',
    props.fired ? 'cell--fired' : '',
    props.last ? 'cell--last' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      ref={setNodeRef}
      className={classes}
      style={{ gridRow: row + 1, gridColumn: col + 1 }}
      onClick={!occupied && !pending && !lock ? () => props.onCellClick(row, col) : undefined}
      data-cell={`${row},${col}`}
      data-tip={tip}
      data-tip-y={tip ? tipY : undefined}
      data-tip-x={tip ? tipX : undefined}
    >
      {boardTile ? (
        <TileView
          tile={boardTile.tile}
          final={final}
          tone={boardTile.owner === 0 ? 'silver' : 'bot'}
          className={[
            hot ? 'tile--hot' : '',
            steal ? 'tile--stealable' : '',
            props.last ? 'tile--drop' : '',
          ].join(' ')}
          onClick={steal ? () => props.onSteal(steal) : undefined}
          onMouseEnter={steal ? () => props.onHover(steal) : undefined}
          onMouseLeave={steal ? () => props.onHover(null) : undefined}
          title={steal ? 'לחץ כדי לגנוב את המילה' : undefined}
        />
      ) : pending ? (
        <DraggableTile
          tile={pending.tile}
          final={final}
          pending={props.pendingOk ? 'ok' : 'bad'}
          disabled={!props.interactive}
          onClick={() => props.onPendingClick(pending.tile.id)}
        />
      ) : lock ? (
        <LockIcon value={lock.turnsLeft} className="cell__lock" />
      ) : premium ? (
        <PixelIcon kind={premium} className="cell__icon" />
      ) : null}
    </div>
  )
}

export function Board(props: BoardProps) {
  const { board, layout, pending, stealable } = props
  const [hover, setHover] = useState<WordRef | null>(null)
  const hotCells = useMemo(
    () => new Set(hover === null ? [] : wordCells(hover).map((c) => cellKey(c.row, c.col))),
    [hover],
  )
  const pendingByCell = useMemo(() => new Map(pending.map((p) => [cellKey(p.row, p.col), p])), [pending])

  return (
    <div className="board" role="grid" aria-label="לוח המשחק">
      {/* The bordered 11x11 core; pedestal cells sit outside it, poking past the frame. */}
      <div className="board__frame" aria-hidden="true" />
      {Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => {
        const row = Math.floor(i / GRID_SIZE)
        const col = i % GRID_SIZE
        const key = cellKey(row, col)
        if (!isPlayable(layout, row, col)) return null
        return (
          <BoardCell
            key={key}
            layout={layout}
            row={row}
            col={col}
            boardTile={board[row][col]}
            pending={pendingByCell.get(key)}
            pendingOk={props.pendingOk}
            final={props.finalCells.has(key)}
            steal={stealable.get(key)}
            hot={hotCells.has(key)}
            fired={props.firedCells.has(key)}
            last={props.lastPlaced.has(key)}
            interactive={props.interactive}
            lock={props.locks.get(key)}
            onCellClick={props.onCellClick}
            onPendingClick={props.onPendingClick}
            onSteal={props.onSteal}
            onHover={setHover}
          />
        )
      })}
    </div>
  )
}

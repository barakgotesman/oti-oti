import type { CSSProperties } from 'react'
import { GRID_SIZE, isPedestal, isPlayable, premiumAt } from '../../engine/constants'
import { cellKey, finalLetterCells, inBounds } from '../../engine/grid'
import type { Board, BoardLayout, Placement, Tile } from '../../engine/types'
import { PixelIcon } from '../../ui/PixelIcon'
import { TileView, type TileTone } from '../../ui/Tile'

interface MiniBoardProps {
  board: Board
  layout: BoardLayout
  /** Tiles resting on the board that have not been played yet. */
  pending?: readonly Placement[]
  /** Outline the resting tiles green (a legal move) instead of gold. */
  pendingOk?: boolean
  /** Colour of a resting tile; defaults to a plain rack tile. */
  pendingTone?: (tile: Tile) => TileTone
  /** Board squares to outline in red, like a word the player is about to steal. */
  hot?: ReadonlySet<string>
  /** The window of the real board to show (the board's own coordinates). */
  top: number
  left: number
  rows: number
  cols: number
  /** Square size in pixels. */
  size?: number
  /** Accessible description of the picture. */
  label: string
}

/** Width of the outer ring that holds the bonus pedestals, relative to a normal square (as on the real board). */
const RING = 0.66

/**
 * A small, non-interactive window onto a board, drawn with the same tiles, squares and bonus icons as the
 * real game screen. The how-to-play screen uses it so its examples look exactly like play.
 */
export function MiniBoard({
  board,
  layout,
  pending = [],
  pendingOk = false,
  pendingTone,
  hot,
  top,
  left,
  rows,
  cols,
  size = 44,
  label,
}: MiniBoardProps) {
  const pendingByCell = new Map(pending.map((p) => [cellKey(p.row, p.col), p]))
  const finals = finalLetterCells(
    (row, col) => inBounds(row, col) && (board[row][col] !== null || pendingByCell.has(cellKey(row, col))),
  )

  /** Outer-ring rows and columns are thinner than the core's, so a pedestal pokes out like on the real board. */
  const track = (index: number): string => (index === 0 || index === GRID_SIZE - 1 ? 'calc(var(--cell) * var(--ring))' : 'var(--cell)')
  const style = {
    '--cell': `${size}px`,
    '--ring': RING,
    gridTemplateRows: Array.from({ length: rows }, (_, i) => track(top + i)).join(' '),
    gridTemplateColumns: Array.from({ length: cols }, (_, i) => track(left + i)).join(' '),
  } as CSSProperties

  return (
    <div className="howto-board" style={style} role="img" aria-label={label}>
      {Array.from({ length: rows * cols }, (_, i) => {
        const row = top + Math.floor(i / cols)
        const col = left + (i % cols)
        if (!isPlayable(layout, row, col)) return null
        const key = cellKey(row, col)
        const placed = board[row][col]
        const resting = pendingByCell.get(key)
        const premium = premiumAt(layout, row, col)
        const kind = isPedestal(layout, row, col) ? 'cell--pedestal' : premium ? `cell--${premium.toLowerCase()}` : ''
        return (
          <div key={key} className={`cell ${kind}`} style={{ gridRow: row - top + 1, gridColumn: col - left + 1 }}>
            {placed ? (
              <TileView
                tile={placed.tile}
                final={finals.has(key)}
                tone={placed.owner === 0 ? 'silver' : 'bot'}
                className={hot?.has(key) ? 'tile--hot' : ''}
              />
            ) : resting ? (
              <TileView
                tile={resting.tile}
                final={finals.has(key)}
                tone={pendingTone?.(resting.tile) ?? 'rack'}
                className={`tile--pending ${pendingOk ? 'tile--pending-ok' : ''}`}
              />
            ) : premium ? (
              <PixelIcon kind={premium} className="cell__icon" />
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

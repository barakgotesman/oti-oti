import { memo } from 'react'
import type { Premium } from '../../engine/types'
import { PixelIcon } from '../../ui/PixelIcon'
import { TileView } from '../../ui/Tile'
import type { ArtPlacement } from './titleBoardArt'

interface TitleBoardCellProps {
  row: number
  col: number
  /** Extra cell classes for the pedestal / centre-star squares. */
  kind: string
  premium: Premium | null
  placed: ArtPlacement | undefined
  /** The square flashes: it belongs to the word just played. */
  fired: boolean
  /** The tile landed in the latest move: it gets the white outline and drops in, like the real board's last move. */
  last: boolean
  /** Score to pop up from this square, if the latest move's popup sits here. */
  score: number | null
  /** Changes with each move so the popup restarts its animation. */
  move: number
}

/**
 * One square of the title-screen board. Memoised so only the squares that change repaint when a move lands.
 */
export const TitleBoardCell = memo(function TitleBoardCell({ row, col, kind, premium, placed, fired, last, score, move }: TitleBoardCellProps) {
  const classes = ['cell', kind, fired ? 'cell--fired' : '', last ? 'cell--last' : ''].filter(Boolean).join(' ')
  return (
    <div className={classes} style={{ gridRow: row + 1, gridColumn: col + 1 }}>
      {placed ? (
        <TileView tile={placed.tile} tone={placed.tone} className={last ? 'tile--drop' : ''} />
      ) : premium ? (
        <PixelIcon kind={premium} className="cell__icon" />
      ) : null}
      {score !== null && (
        <span key={move} className="score-pop menu__score">
          +{score}
        </span>
      )}
    </div>
  )
})

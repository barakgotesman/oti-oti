import { useDraggable } from '@dnd-kit/core'
import type { HTMLAttributes, Ref } from 'react'
import { displayLetter } from '../engine/letters'
import type { Tile as TileModel } from '../engine/types'
import { PixelIcon } from './PixelIcon'

export type TileTone = 'rack' | 'lifted' | 'silver' | 'bot'

const TONE_CLASS: Record<TileTone, string> = {
  rack: '',
  lifted: 'tile--lifted',
  silver: 'tile--silver',
  bot: 'tile--silver tile--bot',
}

interface TileViewProps extends HTMLAttributes<HTMLDivElement> {
  tile: TileModel
  /** Draw the final letter form (ך ם ן ף ץ). */
  final?: boolean
  tone?: TileTone
  innerRef?: Ref<HTMLDivElement>
  /** Turns the tile's lock still holds; the tile shows a padlock and the count while this is set. */
  lockTurns?: number
}

/** A tile with no behaviour of its own: used on the board, in the drag overlay and in the logo. */
export function TileView({
  tile,
  final = false,
  tone = 'rack',
  innerRef,
  lockTurns,
  className = '',
  ...rest
}: TileViewProps) {
  const locked = lockTurns !== undefined
  return (
    <div
      ref={innerRef}
      className={`tile ${TONE_CLASS[tone]} ${locked ? 'tile--locked' : ''} ${className}`}
      {...rest}
    >
      {displayLetter(tile.letter, final)}
      <span className="tile__points">{tile.points}</span>
      {locked && (
        <span className="tile__lock" title={`נעולה עוד ${lockTurns} תורות`}>
          <PixelIcon kind="LOCK" className="tile__lock-icon" />
          <b>{lockTurns}</b>
        </span>
      )}
    </div>
  )
}

interface DraggableTileProps {
  tile: TileModel
  final?: boolean
  tone?: TileTone
  disabled?: boolean
  selected?: boolean
  /** Outline state when resting on the board: whether the whole move is currently legal. */
  pending?: 'ok' | 'bad'
  onClick?: () => void
}

/** A tile the player can drag (pointer) or click-select. Fades while its drag overlay is showing. */
export function DraggableTile({ tile, final, tone, disabled, selected, pending, onClick }: DraggableTileProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `tile-${tile.id}`,
    data: { tileId: tile.id },
    disabled,
  })
  const className = [
    disabled ? '' : 'tile--draggable',
    isDragging ? 'tile--ghost' : '',
    selected ? 'tile--selected' : '',
    pending ? 'tile--pending' : '',
    pending === 'ok' ? 'tile--pending-ok' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <TileView
      tile={tile}
      final={final}
      tone={tone}
      className={className}
      innerRef={setNodeRef}
      onClick={onClick}
      {...listeners}
      {...attributes}
    />
  )
}

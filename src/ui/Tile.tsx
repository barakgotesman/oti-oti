import { useDraggable } from '@dnd-kit/core'
import type { HTMLAttributes, Ref } from 'react'
import type { Tile as TileModel } from '../engine/types'
import { WoolIcon } from './WoolIcon'

export type TileTone = 'rack' | 'lifted' | 'silver' | 'bot'

const TONE_CLASS: Record<TileTone, string> = {
  rack: '',
  lifted: 'tile--lifted',
  silver: 'tile--silver',
  bot: 'tile--silver tile--bot',
}

interface TileViewProps extends HTMLAttributes<HTMLDivElement> {
  tile: TileModel
  tone?: TileTone
  innerRef?: Ref<HTMLDivElement>
}

/**
 * A tile with no behaviour of its own: used on the board, in the drag overlay and in the logo. A wool ball
 * (כדור צמר) shows a ball of wool until its letter is chosen, then the letter with a small wool badge.
 */
export function TileView({ tile, tone = 'rack', innerRef, className = '', ...rest }: TileViewProps) {
  const unbound = tile.wild === true && tile.bound !== true
  return (
    <div
      ref={innerRef}
      className={`tile ${unbound ? 'tile--wool' : TONE_CLASS[tone]} ${className}`}
      {...rest}
      {...(tile.wild === true ? { title: 'כדור צמר: מחליף כל אות, שווה 0' } : {})}
    >
      {unbound ? (
        <WoolIcon className="tile__wool" />
      ) : (
        <>
          {tile.letter}
          {tile.wild === true ? <WoolIcon className="tile__badge" /> : <span className="tile__points">{tile.points}</span>}
        </>
      )}
    </div>
  )
}

interface DraggableTileProps {
  tile: TileModel
  tone?: TileTone
  disabled?: boolean
  selected?: boolean
  /** Outline state when resting on the board: whether the whole move is currently legal. */
  pending?: 'ok' | 'bad'
  onClick?: () => void
}

/** A tile the player can drag (pointer) or click-select. Fades while its drag overlay is showing. */
export function DraggableTile({ tile, tone, disabled, selected, pending, onClick }: DraggableTileProps) {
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
      tone={tone}
      className={className}
      innerRef={setNodeRef}
      onClick={onClick}
      {...listeners}
      {...attributes}
    />
  )
}

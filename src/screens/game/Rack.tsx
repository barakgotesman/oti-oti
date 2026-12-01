import { useDroppable } from '@dnd-kit/core'
import type { Preview } from '../../engine/preview'
import type { LockValue, PlayerId, Tile } from '../../engine/types'
import { DraggableTile } from '../../ui/Tile'
import { DraggableLock } from './DraggableLock'

interface RackProps {
  /** The seat this rack belongs to (drag and drop ids are per seat). */
  seat: PlayerId
  /** Shown instead of move advice while it is the other player's turn, e.g. "התור של חתולי…". */
  waitText: string
  tiles: readonly Tile[]
  /** Tiles that came off a stolen word, drawn in a different colour. */
  liftedIds: ReadonlySet<number>
  selectedTileId: number | null
  preview: Preview
  stealing: boolean
  myTurn: boolean
  hasPending: boolean
  shaking: boolean
  /** The locks the player has not used yet. */
  locksLeft: readonly LockValue[]
  /** The value of the lock being aimed right now, or null when not in lock mode. */
  lockValue: LockValue | null
  onSelect: (tileId: number) => void
  onSubmit: () => void
  onRecall: () => void
  onPass: () => void
  onSelectLock: (value: LockValue) => void
}

/**
 * The player's hand, laid out for the side panel like the original: tiles in two columns (also the
 * drop target for taking tiles back off the board), the live status of the move being built, and the
 * end-turn / take-back / pass buttons.
 */
export function Rack(props: RackProps) {
  const { preview, myTurn, stealing } = props
  const { setNodeRef, isOver } = useDroppable({ id: `tray-${props.seat}` })

  const status = (() => {
    if (props.lockValue !== null) {
      return { text: `לחץ על משבצת ריקה כדי לנעול אותה ל־${props.lockValue} תורות. זה יעלה לך את התור`, tone: 'text-white/90' }
    }
    if (!myTurn) return { text: props.waitText, tone: 'text-white/70' }
    if (preview.status === 'invalid') return { text: preview.reason, tone: 'text-bad' }
    if (preview.status === 'valid') {
      const words = preview.words.map((w) => `${w.text} (${w.score})`).join(' · ')
      const pot = preview.potWon > 0 ? ` · קופה +${preview.potWon}` : ''
      return { text: `${words}${pot} · סה״כ +${preview.gain}`, tone: 'text-good' }
    }
    return {
      text: stealing
        ? 'הנח את כל אותיות המילה הגנובה מחדש והוסף אות מהמחסן'
        : 'גרור אותיות ללוח, או לחץ אות ואז משבצת. הראשונה על כוכב במרכז',
      tone: 'text-white/80',
    }
  })()

  return (
    <div className="rack">
      <div ref={setNodeRef} className={`tray ${isOver ? 'tray--over' : ''}`} aria-label="המחסן">
        {props.tiles.map((tile) => (
          <DraggableTile
            key={tile.id}
            tile={tile}
            tone={props.liftedIds.has(tile.id) ? 'lifted' : 'rack'}
            disabled={!myTurn}
            selected={props.selectedTileId === tile.id}
            onClick={() => props.onSelect(tile.id)}
          />
        ))}
      </div>

      <p className={`rack__status ${status.tone} ${props.shaking ? 'shake' : ''}`} role="status">
        {status.text}
      </p>

      <button className="btn btn--go rack__done" disabled={!myTurn || preview.status !== 'valid'} onClick={props.onSubmit}>
        {stealing ? 'גנוב וסיים תור' : 'סיים תור'}
      </button>
      <div className="rack__locks" aria-label="המנעולים">
        {props.locksLeft.map((value, i) => (
          <DraggableLock
            key={`${value}-${i}`}
            seat={props.seat}
            index={i}
            value={value}
            disabled={!myTurn || props.hasPending || stealing}
            selected={props.lockValue === value}
            onClick={() => props.onSelectLock(value)}
          />
        ))}
      </div>
      <div className="rack__aux">
        <button className="btn btn--ui" disabled={!myTurn || !(props.hasPending || stealing)} onClick={props.onRecall}>
          החזר הכל
        </button>
        <button className="btn btn--ui" disabled={!myTurn} onClick={props.onPass}>
          דלג
        </button>
      </div>
    </div>
  )
}

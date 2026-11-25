import { useDroppable } from '@dnd-kit/core'
import type { Preview } from '../engine/preview'
import type { Tile } from '../engine/types'
import { DraggableTile } from './Tile'

interface RackProps {
  tiles: readonly Tile[]
  /** Tiles that came off a stolen word, drawn in a different colour. */
  liftedIds: ReadonlySet<number>
  selectedTileId: number | null
  preview: Preview
  stealing: boolean
  myTurn: boolean
  hasPending: boolean
  canExchange: boolean
  shaking: boolean
  onSelect: (tileId: number) => void
  onSubmit: () => void
  onRecall: () => void
  onExchange: () => void
  onPass: () => void
}

export function Rack(props: RackProps) {
  const { preview, myTurn, stealing } = props
  const { setNodeRef, isOver } = useDroppable({ id: 'tray' })

  const status = (() => {
    if (!myTurn) return { text: 'התור של הבוט…', tone: 'text-white/60' }
    if (preview.status === 'invalid') return { text: preview.reason, tone: 'text-bad' }
    if (preview.status === 'valid') {
      const words = preview.words.map((w) => `${w.text} (${w.score})`).join(' · ')
      const pot = preview.potWon > 0 ? ` · קופה +${preview.potWon}` : ''
      return { text: `${words}${pot}`, tone: 'text-good' }
    }
    return {
      text: stealing
        ? 'המילה הגנובה בידיים שלך: הנח את כל האותיות מחדש והוסף אות מהמחסן'
        : 'גרור אותיות ללוח (או לחץ אות ואז משבצת). המילה הראשונה על כוכב במרכז',
      tone: 'text-white/70',
    }
  })()

  return (
    <section className="win">
      <div className="win__title">
        <span>{stealing ? 'גניבת מילה' : 'המחסן שלך'}</span>
        <span className="text-sm">
          {preview.status === 'valid' ? `+${preview.gain}` : ''}
        </span>
      </div>
      <div className="win__body flex flex-col gap-3">
        <p className={`min-h-6 text-sm font-semibold ${status.tone} ${props.shaking ? 'shake' : ''}`}>{status.text}</p>

        <div ref={setNodeRef} className={`tray ${isOver ? 'tray--over' : ''}`}>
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
          {props.tiles.length === 0 && <span className="text-sm text-white/50">כל האותיות על הלוח</span>}
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="btn btn--go" disabled={!myTurn || preview.status !== 'valid'} onClick={props.onSubmit}>
            {stealing ? 'גנוב!' : 'שחק'}
          </button>
          <button className="btn btn--grey" disabled={!myTurn || !(props.hasPending || stealing)} onClick={props.onRecall}>
            החזר הכל
          </button>
          <button className="btn btn--grey" disabled={!myTurn || !props.canExchange} onClick={props.onExchange}>
            החלף אותיות
          </button>
          <button className="btn btn--grey" disabled={!myTurn} onClick={props.onPass}>
            דלג
          </button>
        </div>
      </div>
    </section>
  )
}

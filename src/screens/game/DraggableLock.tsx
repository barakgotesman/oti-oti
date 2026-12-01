import { useDraggable } from '@dnd-kit/core'
import type { LockValue } from '../../engine/types'
import { LockIcon } from '../../ui/LockIcon'

interface DraggableLockProps {
  /** Whose hand the lock is in, so two players' locks never share a drag id. */
  seat: number
  /** Position in the player's hand; two locks can share a value, so the index keeps their ids apart. */
  index: number
  value: LockValue
  disabled?: boolean
  /** Picked by click, waiting for an empty square to be clicked (the click alternative to dragging). */
  selected?: boolean
  onClick?: () => void
}

/**
 * A lock in the player's hand. It is dragged onto an empty board square like a letter tile (or clicked,
 * then the square clicked) and fades while its drag overlay is showing.
 */
export function DraggableLock({ seat, index, value, disabled, selected, onClick }: DraggableLockProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `lock-${seat}-${index}`,
    data: { lockValue: value },
    disabled,
  })
  const className = [
    'lock-token',
    disabled ? '' : 'lock-token--draggable',
    isDragging ? 'lock-token--ghost' : '',
    selected ? 'lock-token--selected' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      ref={setNodeRef}
      className={className}
      onClick={disabled ? undefined : onClick}
      title={`מנעול ל־${value} תורות: גרור למשבצת ריקה (עולה תור)`}
      {...listeners}
      {...attributes}
    >
      <LockIcon value={value} />
    </div>
  )
}

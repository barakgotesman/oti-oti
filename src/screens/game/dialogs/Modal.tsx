import type { ReactNode } from 'react'
import { useEscape } from '../../../ui/useEscape'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
}

/**
 * A dialog in the game's window style. Closes on Escape, on the backdrop, or with the title's ✕.
 *
 * @param props.title Text in the title bar.
 * @param props.onClose Called when the player dismisses the dialog.
 */
export function Modal({ title, onClose, children }: ModalProps) {
  useEscape(onClose)
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="win max-h-[90vh] w-full max-w-xl overflow-y-auto" onClick={(event) => event.stopPropagation()}>
        <div className="win__title">
          <span>{title}</span>
          <button className="text-xl leading-none" onClick={onClose} aria-label="סגור">
            ✕
          </button>
        </div>
        <div className="win__body">{children}</div>
      </div>
    </div>
  )
}

import { useEffect } from 'react'

/**
 * Calls `onClose` when the Escape key is pressed, for as long as the calling component (a dialog) is mounted.
 *
 * @param onClose Dismisses the dialog.
 */
export function useEscape(onClose: () => void): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
}

import type { KeyboardEvent } from 'react'
import { useAudioStore } from '@/audio/sfx'

/** How many blocks the meter has; each one is a tenth of the full volume. */
const STEPS = 10

/**
 * The master-volume control shared by the main menu and the game's top bar, drawn as a row of LED
 * blocks in the game's retro style. Click a block to set that level (click the last lit block again to
 * go one lower, down to silence); the arrow keys, Home and End work too. Raising it from silence also
 * un-mutes, so the player never moves it and hears nothing.
 */
export function VolumeSlider() {
  const volume = useAudioStore((s) => s.volume)
  const muted = useAudioStore((s) => s.muted)
  const setVolume = useAudioStore((s) => s.setVolume)
  const toggleMuted = useAudioStore((s) => s.toggleMuted)
  const level = muted ? 0 : Math.round(volume * STEPS)

  /** Applies a new level (0 to STEPS), un-muting when it is audible. */
  const change = (next: number) => {
    const clamped = Math.min(STEPS, Math.max(0, next))
    setVolume(clamped / STEPS)
    if (muted && clamped > 0) toggleMuted()
  }

  /** Keyboard control; arrows follow the visual direction of the (right-to-left) row. */
  const onKeyDown = (event: KeyboardEvent) => {
    const keys: Record<string, number> = {
      ArrowLeft: level + 1,
      ArrowUp: level + 1,
      ArrowRight: level - 1,
      ArrowDown: level - 1,
      Home: 0,
      End: STEPS,
    }
    if (!(event.key in keys)) return
    event.preventDefault()
    change(keys[event.key])
  }

  return (
    <div
      className="volume"
      role="slider"
      tabIndex={0}
      aria-label="עוצמת קול"
      aria-valuemin={0}
      aria-valuemax={STEPS}
      aria-valuenow={level}
      onKeyDown={onKeyDown}
    >
      {Array.from({ length: STEPS }, (_, i) => (
        <button
          key={i}
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className={`volume__bar ${i < level ? 'volume__bar--on' : ''}`}
          style={{ '--step': i } as React.CSSProperties}
          onClick={() => change(level === i + 1 ? i : i + 1)}
        />
      ))}
    </div>
  )
}

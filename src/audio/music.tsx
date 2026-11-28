import { useEffect, useRef } from 'react'
import { useAudioStore } from './sfx'

const SOUNDTRACK_URL = '/music/soundtrack.mp3'

/** Quiet enough to sit under the sound effects (which play at 0.6). */
const MUSIC_VOLUME = 0.3

/**
 * Plays the looping soundtrack for the whole app. Browsers refuse to autoplay audio, so playback
 * starts on the player's first click or key press; the shared mute toggle pauses and resumes it.
 * Renders nothing.
 */
export function MusicPlayer() {
  const muted = useAudioStore((s) => s.muted)
  const audio = useRef<HTMLAudioElement | null>(null)
  const unlocked = useRef(false)
  const mutedNow = useRef(muted)

  useEffect(() => {
    const element = new Audio(SOUNDTRACK_URL)
    element.loop = true
    element.volume = MUSIC_VOLUME
    element.preload = 'auto'
    audio.current = element

    /** First gesture from the player: from now on the browser lets us play. */
    const unlock = () => {
      unlocked.current = true
      if (!mutedNow.current) void element.play().catch(() => {})
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)

    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      element.pause()
      audio.current = null
    }
  }, [])

  useEffect(() => {
    mutedNow.current = muted
    const element = audio.current
    if (element === null || !unlocked.current) return
    if (muted) element.pause()
    else void element.play().catch(() => {})
  }, [muted])

  return null
}

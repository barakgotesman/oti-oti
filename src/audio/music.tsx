import { useEffect, useRef } from 'react'
import { useAudioStore } from './sfx'

const SOUNDTRACK_URL = '/music/soundtrack.mp3'

/** Quiet enough to sit under the sound effects (which play at 0.6). */
const MUSIC_VOLUME = 0.3
/** How long the music takes to fade back in after a jingle. */
const FADE_IN_MS = 600

/**
 * Plays the looping soundtrack for the whole app. Browsers refuse to autoplay audio, so playback
 * starts on the player's first click or key press. The shared mute toggle pauses and resumes it, and
 * so does a jingle (`holdMusic`): the music pauses for the jingle and fades back in afterwards, from
 * where it left off. Renders nothing.
 */
export function MusicPlayer() {
  const muted = useAudioStore((s) => s.muted)
  const jingle = useAudioStore((s) => s.musicHeld)
  const gamePaused = useAudioStore((s) => s.gamePaused)
  const held = jingle || gamePaused
  const volume = useAudioStore((s) => s.volume)
  const level = useRef(MUSIC_VOLUME * volume)
  const audio = useRef<HTMLAudioElement | null>(null)
  const unlocked = useRef(false)
  const silentNow = useRef(muted || held)
  const fade = useRef<ReturnType<typeof setInterval> | undefined>(undefined)

  useEffect(() => {
    const element = new Audio(SOUNDTRACK_URL)
    element.loop = true
    element.volume = level.current
    element.preload = 'auto'
    audio.current = element

    /** First gesture from the player: from now on the browser lets us play. */
    const unlock = () => {
      unlocked.current = true
      if (!silentNow.current) void element.play().catch(() => {})
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)

    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      clearInterval(fade.current)
      element.pause()
      audio.current = null
    }
  }, [])

  useEffect(() => {
    silentNow.current = muted || held
    const element = audio.current
    if (element === null || !unlocked.current) return
    clearInterval(fade.current)
    if (muted || held) {
      element.pause()
      return
    }
    // Back in: start quietly and fade up to the normal level.
    element.volume = 0
    void element.play().catch(() => {})
    const started = Date.now()
    fade.current = setInterval(() => {
      const progress = Math.min(1, (Date.now() - started) / FADE_IN_MS)
      element.volume = level.current * progress
      if (progress === 1) clearInterval(fade.current)
    }, 50)
    return () => clearInterval(fade.current)
  }, [muted, held])

  /** Follows the master volume slider live; a running fade-in picks up the new level too. */
  useEffect(() => {
    level.current = MUSIC_VOLUME * volume
    if (audio.current !== null && !silentNow.current) audio.current.volume = level.current
  }, [volume])

  return null
}

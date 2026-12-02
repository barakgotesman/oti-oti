import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'
import useSound from 'use-sound'
import { create } from 'zustand'

export type SfxName = 'pickup' | 'snap' | 'buzz' | 'chime' | 'play' | 'steal' | 'lock' | 'meow' | 'happy' | 'pot' | 'turn' | 'end'

const MUTE_KEY = 'oti-oti:muted'

function readMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1'
  } catch {
    return false
  }
}

/** How long the happy jingle lasts (a little more than the 1.42s file), so the music stays paused for all of it. */
export const JINGLE_MS = 1500

interface AudioStore {
  muted: boolean
  /** True while the soundtrack is paused to make room for a jingle. */
  musicHeld: boolean
  toggleMuted: () => void
  /** Pauses the soundtrack for `ms` milliseconds, then lets it resume; a newer call restarts the wait. */
  holdMusic: (ms: number) => void
}

/** The pending "let the music back in" timer, so overlapping jingles extend the pause instead of cutting it short. */
let releaseTimer: ReturnType<typeof setTimeout> | undefined

export const useAudioStore = create<AudioStore>((set, get) => ({
  muted: readMuted(),
  musicHeld: false,
  holdMusic: (ms) => {
    clearTimeout(releaseTimer)
    set({ musicHeld: true })
    releaseTimer = setTimeout(() => set({ musicHeld: false }), ms)
  },
  toggleMuted: () => {
    const muted = !get().muted
    try {
      window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0')
    } catch {
      // Preference just won't persist.
    }
    set({ muted })
  },
}))

type Play = (name: SfxName) => void
const SfxContext = createContext<Play>(() => {})

/** Loads every effect once (use-sound / Howler) and exposes `play(name)` to the tree. */
export function SfxProvider({ children }: { children: ReactNode }) {
  const muted = useAudioStore((s) => s.muted)
  const options = { soundEnabled: !muted, volume: 0.6 }
  const [pickup] = useSound('/sounds/pickup.wav', options)
  const [snap] = useSound('/sounds/snap.wav', options)
  const [buzz] = useSound('/sounds/buzz.wav', options)
  const [chime] = useSound('/sounds/chime.wav', options)
  const [play] = useSound('/sounds/play.wav', options)
  const [steal] = useSound('/sounds/steal.wav', options)
  const [lock] = useSound('/sounds/lock.wav', options)
  const [meow] = useSound('/sounds/meow.wav', options)
  const [happy] = useSound('/sounds/happy.wav', options)
  const [pot] = useSound('/sounds/pot.wav', options)
  const [turn] = useSound('/sounds/turn.wav', options)
  const [end] = useSound('/sounds/end.wav', options)

  const sounds = useMemo(
    () => ({ pickup, snap, buzz, chime, play, steal, lock, meow, happy, pot, turn, end }),
    [pickup, snap, buzz, chime, play, steal, lock, meow, happy, pot, turn, end],
  )
  const playSound = useCallback<Play>((name) => sounds[name](), [sounds])

  return <SfxContext.Provider value={playSound}>{children}</SfxContext.Provider>
}

export function useSfx(): Play {
  return useContext(SfxContext)
}

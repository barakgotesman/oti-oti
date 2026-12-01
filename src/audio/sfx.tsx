import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'
import useSound from 'use-sound'
import { create } from 'zustand'

export type SfxName = 'pickup' | 'snap' | 'buzz' | 'chime' | 'play' | 'steal' | 'lock' | 'pot' | 'turn' | 'end'

const MUTE_KEY = 'oti-oti:muted'

function readMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1'
  } catch {
    return false
  }
}

interface AudioStore {
  muted: boolean
  toggleMuted: () => void
}

export const useAudioStore = create<AudioStore>((set, get) => ({
  muted: readMuted(),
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
  const [pot] = useSound('/sounds/pot.wav', options)
  const [turn] = useSound('/sounds/turn.wav', options)
  const [end] = useSound('/sounds/end.wav', options)

  const sounds = useMemo(
    () => ({ pickup, snap, buzz, chime, play, steal, lock, pot, turn, end }),
    [pickup, snap, buzz, chime, play, steal, lock, pot, turn, end],
  )
  const playSound = useCallback<Play>((name) => sounds[name](), [sounds])

  return <SfxContext.Provider value={playSound}>{children}</SfxContext.Provider>
}

export function useSfx(): Play {
  return useContext(SfxContext)
}

import { useEffect, useState } from 'react'
import { BrowserRouter } from 'react-router'
import { MusicPlayer } from '../audio/music'
import { SfxProvider } from '../audio/sfx'
import { LoadingScreen } from '../screens/menu/LoadingScreen'
import { MainMenuScreen } from '../screens/menu/MainMenuScreen'
import { useGameStore } from '../store/gameStore'
import { AppRoutes } from './routes'

/**
 * Root component: provides sound and music to the whole app and sets up the routes.
 */
export default function App() {
  return (
    <SfxProvider>
      <MusicPlayer />
      <BrowserRouter>
        <Root />
      </BrowserRouter>
    </SfxProvider>
  )
}

/**
 * Starts loading the dictionary (and any saved game) behind the splash screen, then serves the routes.
 */
function Root() {
  const loadError = useGameStore((s) => s.loadError)

  useEffect(() => {
    void useGameStore.getState().init()
  }, [])

  // Keep the loading screen up long enough to see the logo's jump sequence, even if the dictionary is quick.
  const [splashDone, setSplashDone] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), 2200)
    return () => clearTimeout(timer)
  }, [])

  if (loadError) return <MainMenuScreen />
  // The menu doesn't need the dictionary until a game starts (its new-game key shows "loading" until then).
  if (!splashDone) return <LoadingScreen />
  return <AppRoutes />
}

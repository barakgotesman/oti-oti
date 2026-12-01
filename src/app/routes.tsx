import { Navigate, Route, Routes } from 'react-router'
import { useGameStore } from '../store/gameStore'
import { GameScreen } from '../screens/game/GameScreen'
import { HowToPlayScreen } from '../screens/how-to-play/HowToPlayScreen'
import { LoadingScreen } from '../screens/menu/LoadingScreen'
import { MainMenuScreen } from '../screens/menu/MainMenuScreen'

/**
 * The game route: holds the splash up until the dictionary is loaded, then shows the board.
 */
function GameRoute() {
  const dict = useGameStore((s) => s.dict)
  return dict ? <GameScreen /> : <LoadingScreen />
}

/**
 * The route table: `/` main menu, `/game` the board, `/how-to-play` the guide. Unknown paths go back to the menu.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<MainMenuScreen />} />
      <Route path="/game" element={<GameRoute />} />
      <Route path="/how-to-play" element={<HowToPlayScreen />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

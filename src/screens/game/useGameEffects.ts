import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useSfx } from '../../audio/sfx'
import { BOT, useGameStore } from '../../store/gameStore'

const HELP_SEEN_KEY = 'oti-oti:help-seen'

/**
 * Wires the game screen's side effects: the first-run help redirect, the bot's turn, move and game-end
 * sounds, the rejected-move buzz and Enter/Escape shortcuts.
 *
 * @returns `shaking`, true for a moment after a rejected move so the rack can shake.
 */
export function useGameEffects(): { shaking: boolean } {
  const { game, lastEvent, rejectCount, runBotTurn } = useGameStore()
  const play = useSfx()
  const navigate = useNavigate()
  const [shaking, setShaking] = useState(false)

  // First time in a game: show how to play once, then remember it was seen.
  const hasGame = game !== null
  useEffect(() => {
    if (!hasGame) return
    try {
      if (window.localStorage.getItem(HELP_SEEN_KEY) !== null) return
      window.localStorage.setItem(HELP_SEEN_KEY, '1')
    } catch {
      return // Storage blocked: skip rather than nag on every game.
    }
    navigate('/how-to-play', { state: { from: 'game' }, replace: true })
  }, [hasGame, navigate])

  const turn = game?.turn
  const status = game?.status
  useEffect(() => {
    if (status === 'playing' && turn === BOT) {
      play('turn')
      void runBotTurn()
    }
    if (status === 'over') play('end')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, status])

  // Sound + celebration for every move that lands on the board.
  const lastSeen = useRef(lastEvent)
  useEffect(() => {
    if (lastEvent === null || lastEvent === lastSeen.current) return
    lastSeen.current = lastEvent
    if (lastEvent.kind === 'steal') play('steal')
    else if (lastEvent.kind === 'play') play('play')
    else if (lastEvent.kind === 'lock') play('lock')
    if (lastEvent.potWon > 0) setTimeout(() => play('pot'), 250)
    else if (lastEvent.premiumCells.length > 0) setTimeout(() => play('chime'), 150)
  }, [lastEvent, play])

  useEffect(() => {
    if (rejectCount === 0) return
    play('buzz')
    setShaking(true)
    const timer = setTimeout(() => setShaking(false), 320)
    return () => clearTimeout(timer)
  }, [rejectCount, play])

  // Enter ends the turn (submits the tiles on the board), Escape takes everything back.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const state = useGameStore.getState()
      if (event.key === 'Enter') state.submit()
      else if (event.key === 'Escape') state.recall()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return { shaking }
}

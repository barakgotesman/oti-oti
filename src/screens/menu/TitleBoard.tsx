import { useMemo } from 'react'
import { GRID_SIZE, isPedestal, isPlayable, premiumAt, randomLayout } from '../../engine/constants'
import { mulberry32 } from '../../engine/rng'
import { ART_MOVES, ART_PLACEMENTS } from './titleBoardArt'
import { TitleBoardCell } from './TitleBoardCell'
import { useTitleBoardPlayback } from './useTitleBoardPlayback'

/**
 * The title-screen board art: the same board the game uses (framed 10x10 core, thick bevels, centre
 * stars, bonus pedestals poking out past the border). The pedestals come from the game's own random layout
 * generator, so the board looks a little different on every visit. A demo game is played on it in a loop
 * (see `useTitleBoardPlayback`): each move drops a whole word on the board with the real game's own effects
 * (tiles drop, the word's squares flash, the new tiles get the "last move" outline) and pops its score.
 */
export function TitleBoard() {
  const layout = useMemo(() => randomLayout(mulberry32((Math.random() * 2 ** 32) >>> 0)), [])
  const played = useTitleBoardPlayback()

  const onBoard = new Map(ART_PLACEMENTS.filter((p) => p.move < played).map((p) => [p.key, p]))
  const latest = played > 0 ? ART_MOVES[played - 1] : null
  const fired = new Set(latest?.keys)

  return (
    <div className="menu__art" aria-hidden="true">
      <div className="board">
        <div className="board__frame" />
        {Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => {
          const row = Math.floor(i / GRID_SIZE)
          const col = i % GRID_SIZE
          if (!isPlayable(layout, row, col)) return null
          const key = `${row},${col}`
          const premium = premiumAt(layout, row, col)
          const placed = onBoard.get(key)
          const popup = latest !== null && latest.anchor === key
          return (
            <TitleBoardCell
              key={key}
              row={row}
              col={col}
              kind={isPedestal(layout, row, col) ? 'cell--pedestal' : premium === 'START' ? 'cell--start' : ''}
              premium={premium}
              placed={placed}
              fired={fired.has(key)}
              last={placed !== undefined && placed.move === played - 1}
              score={popup ? latest.score : null}
              move={popup ? played : 0}
            />
          )
        })}
      </div>
    </div>
  )
}

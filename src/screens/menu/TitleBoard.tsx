import { useMemo } from 'react'
import { GRID_SIZE, isPedestal, isPlayable, premiumAt, randomLayout } from '../../engine/constants'
import { mulberry32 } from '../../engine/rng'
import { tileFor } from '../../engine/tiles'
import type { Tile } from '../../engine/types'
import { PixelIcon } from '../../ui/PixelIcon'
import { TileView } from '../../ui/Tile'

/**
 * The crossword shown on the title-screen board. Coordinates are the real board's (the core is rows and
 * columns 1..10) and every word covers or crosses one of the four centre stars, like a real opening.
 */
const ART_WORDS: ReadonlyArray<{ word: string; row: number; col: number; dir: 'across' | 'down'; tone: 'silver' | 'bot' }> = [
  { word: 'בונוס', row: 5, col: 2, dir: 'across', tone: 'silver' },
  { word: 'הבל', row: 4, col: 2, dir: 'down', tone: 'bot' },
  { word: 'אמנה', row: 3, col: 4, dir: 'down', tone: 'bot' },
  { word: 'אותי', row: 3, col: 4, dir: 'across', tone: 'silver' },
  { word: 'סוס', row: 5, col: 6, dir: 'down', tone: 'bot' },
  { word: 'סוף', row: 7, col: 6, dir: 'across', tone: 'silver' },
]

/**
 * The title-screen board art: the same board the game uses (framed 10x10 core, thick bevels, centre
 * stars, bonus pedestals poking out past the border) with a crossword on it. The pedestals come from the
 * game's own random layout generator, so the board looks a little different on every visit.
 */
export function TitleBoard() {
  const layout = useMemo(() => randomLayout(mulberry32((Math.random() * 2 ** 32) >>> 0)), [])
  const crossword = useMemo(() => {
    const cells = new Map<string, { tile: Tile; tone: 'silver' | 'bot'; final: boolean }>()
    let id = 0
    for (const { word, row, col, dir, tone } of ART_WORDS) {
      Array.from(word).forEach((letter, i) => {
        const r = dir === 'down' ? row + i : row
        const c = dir === 'across' ? col + i : col
        cells.set(`${r},${c}`, { tile: tileFor(letter, id++), tone, final: false })
      })
    }
    // The last letter of a horizontal word takes its final form, as on the real board.
    for (const [key, cell] of cells) {
      const [r, c] = key.split(',').map(Number)
      if (cells.has(`${r},${c - 1}`) && !cells.has(`${r},${c + 1}`)) cell.final = true
    }
    return cells
  }, [])

  return (
    <div className="menu__art" aria-hidden="true">
      <div className="board">
        <div className="board__frame" />
        {Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => {
          const row = Math.floor(i / GRID_SIZE)
          const col = i % GRID_SIZE
          if (!isPlayable(layout, row, col)) return null
          const premium = premiumAt(layout, row, col)
          const entry = crossword.get(`${row},${col}`)
          const kind = isPedestal(layout, row, col) ? 'cell--pedestal' : premium === 'START' ? 'cell--start' : ''
          return (
            <div key={`${row},${col}`} className={`cell ${kind}`} style={{ gridRow: row + 1, gridColumn: col + 1 }}>
              {entry ? (
                <TileView tile={entry.tile} final={entry.final} tone={entry.tone} />
              ) : premium ? (
                <PixelIcon kind={premium} className="cell__icon" />
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}

import type { ReactElement } from 'react'
import type { Premium } from '../engine/types'

/** Everything PixelIcon can draw: the bonus squares plus the padlock shown on locked tiles. */
export type IconKind = Premium | 'LOCK'

/** 8x8 pixel sprites for the bonus squares, in the spirit of the fruit and gems on the Bonus board. */
export const SPRITES: Readonly<Record<IconKind, readonly string[]>> = {
  // cherry: letter x2
  DL: ['....gg..', '...g..g.', '..g....g', '.rr..rr.', 'rwrr.rwr', 'rrrr.rrr', 'rrrr.rrr', '.rr..rr.'],
  // grapes: letter x3
  TL: ['...gg...', '....g...', '.pp.pp..', 'pwpppwp.', 'pppppppp', '.pwppwp.', '..pppp..', '...pp...'],
  // apple: word x2
  DW: ['....g...', '...gg...', '.rrrrrr.', 'rwrrrrrr', 'rrrrrrrr', 'rrrrrrrr', '.rrrrrr.', '..rr.rr.'],
  // watermelon slice: word x3
  TW: ['........', 'gggggggg', 'gllllllg', '.lrrkrl.', '.lrkrrl.', '..lrrl..', '...ll...', '........'],
  // gem: the pot (קופה)
  GEM: ['..cccc..', '.cwcccb.', 'cwccccbb', 'ccccccbb', '.cccccb.', '..cccb..', '...cb...', '....b...'],
  // star: opening square
  START: ['...yy...', '...yy...', 'yyyyyyyy', '.yyyyyy.', '..yyyy..', '.yyyyyy.', '.yy..yy.', 'y......y'],
  // padlock: a locked tile (מנעול)
  LOCK: ['..kkkk..', '.k....k.', '.k....k.', 'yyyyyyyy', 'yyykkyyy', 'yyykkyyy', 'yyyyyyyy', '.yyyyyy.'],
}

const PALETTE: Readonly<Record<string, string>> = {
  r: '#d82020',
  w: '#ffffff',
  g: '#2f9e2f',
  l: '#b9f27c',
  p: '#9b3fd0',
  c: '#5de0ff',
  b: '#1f6fd0',
  k: '#202020',
  y: '#ffd23f',
}

/** Draws one 8x8 pixel sprite as crisp SVG squares. */
export function PixelIcon({ kind, className }: { kind: IconKind; className?: string }) {
  const rects: ReactElement[] = []
  SPRITES[kind].forEach((line, y) => {
    Array.from(line).forEach((ch, x) => {
      const fill = PALETTE[ch]
      if (fill !== undefined) rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />)
    })
  })
  return (
    <svg viewBox="0 0 8 8" className={`pixel-icon ${className ?? ''}`} aria-hidden="true">
      {rects}
    </svg>
  )
}

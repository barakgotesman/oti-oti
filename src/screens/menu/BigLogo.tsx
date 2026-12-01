import { tileFor } from '../../engine/tiles'
import { Mascot } from '../../ui/Mascot'
import { TileView } from '../../ui/Tile'

/** Seconds between one tile's jump and the next, so the letters hop in reading order. */
const JUMP_STAGGER = 0.13

/**
 * The two-row "אותי אותי" tile logo.
 *
 * @param props.animated Every tile jumps in turn, first letter to last, without a break (loading screen).
 * @param props.idle A calmer loop for the main menu: one hop wave through the letters, a rest, repeat.
 */
export function BigLogo({ animated = false, idle = false }: { animated?: boolean; idle?: boolean }) {
  const rows = [
    { word: 'אותי', tilt: -2 },
    { word: 'אותי', tilt: 2 },
  ]
  let order = 0
  return (
    <div
      className={`menu__logo relative flex flex-col gap-3 ${animated ? 'menu__logo--animated' : ''} ${idle ? 'menu__logo--idle' : ''}`}
      aria-label="אותי אותי"
      style={{ ['--tile' as string]: 'clamp(38px, min(6.4vw, 9.5vh), 84px)' }}
    >
      {/* The cat jester peeks over the corner of the logo, like the joker on the original title screen. */}
      <Mascot crop="head" mood={animated ? 'cheer' : 'happy'} className="menu__mascot" size={96} />
      {rows.map(({ word, tilt }, row) => (
        <div key={row} className="flex gap-1.5" style={{ transform: `rotate(${tilt}deg)` }}>
          {Array.from(word).map((letter) => {
            const index = order++
            return (
              <TileView
                key={index}
                tile={tileFor(letter, 100 + index)}
                className={`menu__logo-tile ${animated ? 'tile--jump' : ''} ${idle ? 'tile--hop' : ''}`}
                style={animated || idle ? { animationDelay: `${index * JUMP_STAGGER}s` } : undefined}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}

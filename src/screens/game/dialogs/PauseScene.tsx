import { Mascot } from '../../../ui/Mascot'
import { WoolIcon } from '../../../ui/WoolIcon'

/**
 * The picture in the pause window: the cat watching a ball of wool roll back and forth at its feet, its head
 * swaying and its eyes following the ball. Pure SVG art animated with CSS (see `.pause-scene` in game.css),
 * and still under reduced motion.
 */
export function PauseScene() {
  return (
    <div className="pause-scene" aria-hidden="true">
      <Mascot mood="happy" size={150} />
      <div className="pause-scene__shadow" />
      <div className="pause-scene__ball">
        <WoolIcon />
      </div>
    </div>
  )
}

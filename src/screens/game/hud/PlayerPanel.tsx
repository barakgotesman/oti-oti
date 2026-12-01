import type { ReactNode } from 'react'
import { Led } from './Led'

interface PlayerPanelProps {
  title: string
  score: number
  active: boolean
  /** The panel that holds the player's tiles is wider. */
  wide?: boolean
  children?: ReactNode
}

/**
 * A narrow side panel for one player: a title bar, the LED score and whatever extra content fits.
 *
 * @param props.active Highlights the panel while it is this player's turn.
 */
export function PlayerPanel({ title, score, active, wide, children }: PlayerPanelProps) {
  return (
    <section className={`pp ${active ? 'pp--active' : ''} ${wide ? 'pp--wide' : ''}`}>
      <div className="pp__title">{title}</div>
      <Led value={score} digits={4} />
      <div className="pp__body">{children}</div>
    </section>
  )
}

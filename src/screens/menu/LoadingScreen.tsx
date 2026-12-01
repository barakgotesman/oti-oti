import './menu.css'
import { BigLogo } from './BigLogo'

/** Shown while the dictionary loads (and for a moment after, so the jump sequence is seen). */
export function LoadingScreen() {
  return (
    <main className="menu">
      <div className="menu__stripe" aria-hidden="true" />
      <div className="menu__red" aria-hidden="true" />
      <div className="relative z-10 flex h-full flex-col items-center justify-center gap-8">
        <BigLogo animated />
        <p className="font-display text-2xl text-white [text-shadow:3px_3px_0_#000]" role="status">
          טוען מילון<span className="loading-dots" aria-hidden="true" />
        </p>
      </div>
    </main>
  )
}

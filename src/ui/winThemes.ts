/**
 * The colour themes of the shared window frame (`.win` in styles/base.css). The colour tells the player what
 * kind of window it is, so it is chosen by meaning, never for variety:
 *  - `blue` (the default): utility windows (guide, legend, letters table, credits, setup).
 *  - `green`: good news (the game starts, a win, a turn that scored).
 *  - `red`: bad or sad news (a loss, a wasted turn).
 */
export type WinTheme = 'blue' | 'green' | 'red'

/**
 * The class names of a window in the given theme.
 *
 * @param theme The colour theme (defaults to the utility blue).
 * @param extra Any other classes to add.
 */
export function winClass(theme: WinTheme = 'blue', extra = ''): string {
  return ['win', theme === 'blue' ? '' : `win--${theme}`, extra].filter(Boolean).join(' ')
}

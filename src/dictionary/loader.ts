import { Dictionary, type DictionarySource } from './index'

/**
 * Lets the browser paint (and start the loading animation) before the heavy parse blocks the thread.
 * Browsers never fire animation frames in a hidden or minimized tab, so a timer backs it up: without it,
 * a game opened in a background tab would stay on the loading screen forever.
 */
const nextPaint = (): Promise<void> =>
  new Promise((resolve) => {
    const done = () => setTimeout(resolve, 60)
    requestAnimationFrame(done)
    setTimeout(done, 300)
  })

/**
 * Loads the generated word list and builds the in-memory dictionary (lazy chunk, parsed once).
 *
 * @returns The ready-to-query dictionary.
 */
export async function loadDictionary(): Promise<Dictionary> {
  await nextPaint()
  const file = (await import('../data/dictionary.json')).default as DictionarySource
  return new Dictionary(file)
}

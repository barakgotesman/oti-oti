import { Dictionary, type DictionarySource } from './index'

/** Lets the browser paint (and start the loading animation) before the heavy parse blocks the thread. */
const nextPaint = (): Promise<void> =>
  new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 60)))

export async function loadDictionary(): Promise<Dictionary> {
  await nextPaint()
  const file = (await import('../data/dictionary.json')).default as DictionarySource
  return new Dictionary(file)
}

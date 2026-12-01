import { describe, expect, it } from 'vitest'
import { displayLetter, normalize, toDisplayWord } from '@/engine/letters'

describe('letters', () => {
  it('folds final letters into base forms and back for display', () => {
    expect(normalize('שלום')).toBe('שלומ')
    expect(displayLetter('מ', true)).toBe('ם')
    expect(displayLetter('מ', false)).toBe('מ')
    expect(toDisplayWord('שלומ')).toBe('שלום')
  })
})

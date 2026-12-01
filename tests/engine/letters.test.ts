import { describe, expect, it } from 'vitest'
import { normalize } from '@/engine/letters'

describe('letters', () => {
  it('folds final letters into base forms so words compare in one alphabet', () => {
    expect(normalize('שלום')).toBe('שלומ')
    expect(normalize('אץ')).toBe('אצ')
    expect(normalize('שלומ')).toBe('שלומ')
  })
})

import { describe, expect, it } from 'vitest'
import { mulberry32 } from '@/engine/rng'
import { createBag, DISTRIBUTION } from '@/engine/tiles'


describe('tiles', () => {
  it('builds the full bag with unique ids', () => {
    const bag = createBag(mulberry32(1))
    const expected = Object.values(DISTRIBUTION).reduce((sum, s) => sum + s.count, 0)
    expect(bag).toHaveLength(expected)
    expect(new Set(bag.map((t) => t.id)).size).toBe(expected)
  })
})

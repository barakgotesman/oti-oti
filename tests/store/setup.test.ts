import { describe, expect, it } from 'vitest'
import { DIFFICULTIES } from '@/bot/config'
import {
  BOT_NAME,
  BOT_NAME_TWO,
  MAX_NAME_LENGTH,
  botConfigFor,
  defaultSetup,
  humanCount,
  isHuman,
  sanitizeSetup,
  seatName,
  seatNames,
  soleHuman,
  type GameSetup,
} from '@/store/setup'

const human = (name: string) => ({ kind: 'human', name }) as const
const bot = (difficulty: 'easy' | 'medium' | 'hard') => ({ kind: 'bot', difficulty }) as const

describe('the player setup', () => {
  it('starts as the player against a medium cat', () => {
    expect(defaultSetup()).toEqual([human('אתה'), bot('medium')])
    expect(defaultSetup('hard')[1]).toEqual(bot('hard'))
  })

  it('knows who is a person and who is the lone human', () => {
    const solo = defaultSetup()
    expect(isHuman(solo, 0)).toBe(true)
    expect(isHuman(solo, 1)).toBe(false)
    expect(humanCount(solo)).toBe(1)
    expect(soleHuman(solo)).toBe(0)
    expect(soleHuman([bot('easy'), human('דני')])).toBe(1)
    expect(soleHuman([human('א'), human('ב')])).toBeNull()
    expect(soleHuman([bot('easy'), bot('hard')])).toBeNull()
    expect(humanCount([bot('easy'), bot('hard')])).toBe(0)
  })

  it('names the seats: trimmed human names, a fallback for empty ones, and two different cats', () => {
    expect(seatName([human('  דני  '), bot('easy')], 0)).toBe('דני')
    expect(seatName([human('   '), bot('easy')], 0)).toBe('שחקן 1')
    expect(seatName([bot('easy'), human('')], 1)).toBe('שחקן 2')
    expect(seatName([human('א'.repeat(40)), bot('easy')], 0)).toHaveLength(MAX_NAME_LENGTH)
    expect(seatName(defaultSetup(), 1)).toBe(BOT_NAME)
    expect(seatNames([bot('easy'), bot('hard')])).toEqual([BOT_NAME, BOT_NAME_TWO])
    expect(seatName([bot('easy'), human('דני')], 0)).toBe(BOT_NAME)
  })

  it('tells two people with the same name apart', () => {
    expect(seatNames([human('דני'), human('דני')])).toEqual(['דני', 'דני 2'])
    expect(seatNames([human(''), human('')])).toEqual(['שחקן 1', 'שחקן 2'])
  })

  it('gives bot settings only to bot seats', () => {
    const setup: GameSetup = [human('דני'), bot('hard')]
    expect(botConfigFor(setup, 0)).toBeNull()
    expect(botConfigFor(setup, 1)).toBe(DIFFICULTIES.hard)
  })

  it('cleans up stored setups and rejects bad ones', () => {
    expect(sanitizeSetup([human('  דני '), bot('easy')])).toEqual([human('דני'), bot('easy')])
    expect(sanitizeSetup([{ kind: 'human' }, bot('hard')])).toEqual([human(''), bot('hard')])
    expect(sanitizeSetup([{ kind: 'human', name: 'x'.repeat(50) }, bot('easy')])?.[0]).toEqual(human('x'.repeat(MAX_NAME_LENGTH)))
    expect(sanitizeSetup(null)).toBeNull()
    expect(sanitizeSetup([human('a')])).toBeNull()
    expect(sanitizeSetup([human('a'), { kind: 'bot', difficulty: 'impossible' }])).toBeNull()
    expect(sanitizeSetup([human('a'), { kind: 'robot' }])).toBeNull()
    expect(sanitizeSetup('nope')).toBeNull()
  })
})

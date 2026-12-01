import { describe, expect, it } from 'vitest'
import { summarizeStart } from '@/screens/game/gameStart'
import { defaultSetup, type GameSetup } from '@/store/setup'

describe('the "game starts" announcement', () => {
  it('tells a lone human who opens the game in the second person', () => {
    const start = summarizeStart(defaultSetup())
    expect(start.starter).toBe(0)
    expect(start.headline).toBe('אתה פותח את המשחק!')
    expect(start.matchup).toBe('אתה נגד חתולי')
  })

  it('names the opener when a bot or two people play', () => {
    const botFirst: GameSetup = [{ kind: 'bot', difficulty: 'hard' }, { kind: 'human', name: 'דני' }]
    expect(summarizeStart(botFirst).headline).toBe('חתולי פותח את המשחק!')
    expect(summarizeStart(botFirst).matchup).toBe('חתולי נגד דני')
    const twoPeople: GameSetup = [{ kind: 'human', name: 'דני' }, { kind: 'human', name: 'רותי' }]
    expect(summarizeStart(twoPeople).headline).toBe('דני פותח את המשחק!')
    expect(summarizeStart(twoPeople, 1).headline).toBe('רותי פותח את המשחק!')
    const twoBots: GameSetup = [{ kind: 'bot', difficulty: 'easy' }, { kind: 'bot', difficulty: 'hard' }]
    expect(summarizeStart(twoBots).matchup).toBe('חתולי נגד חתולון')
  })

  it('reminds that the first word must cover a centre star', () => {
    expect(summarizeStart(defaultSetup()).hint).toContain('כוכבי המרכז')
  })
})

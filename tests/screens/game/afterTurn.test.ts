import { describe, expect, it } from 'vitest'
import type { GameEvent } from '@/engine/types'
import { celebratesPlayer, summarizeTurn } from '@/screens/game/afterTurn'
import { defaultSetup, type GameSetup } from '@/store/setup'

const event = (over: Partial<GameEvent>): GameEvent => ({
  turnNumber: 1,
  kind: 'play',
  player: 0,
  word: 'עם',
  extraWords: [],
  score: 11,
  potWon: 0,
  placed: [{ row: 5, col: 5 }, { row: 5, col: 6 }],
  premiumCells: [],
  ...over,
})

/** A person (seat 0) against the cat (seat 1), the usual game. */
const solo = defaultSetup()
const twoPeople: GameSetup = [{ kind: 'human', name: 'דני' }, { kind: 'human', name: 'רותי' }]
const twoBots: GameSetup = [{ kind: 'bot', difficulty: 'easy' }, { kind: 'bot', difficulty: 'hard' }]

describe('the after-turn popup wording', () => {
  it('speaks to a lone player in second person and about the cat in third person', () => {
    const mine = summarizeTurn(event({}), solo)
    expect(mine.title).toBe('התור שלך')
    expect(mine.verdict).toBe('קיבלת 11 נקודות.')
    expect(mine.word).toBe('עם')
    expect(mine.points).toBe(11)
    const cat = summarizeTurn(event({ player: 1 }), solo)
    expect(cat.title).toBe('התור של חתולי')
    expect(cat.headline).toBe('חתולי הניח מילה')
    expect(cat.verdict).toBe('חתולי קיבל 11 נקודות.')
  })

  it('names both players when two people play, and both cats when two bots play', () => {
    const first = summarizeTurn(event({}), twoPeople)
    expect(first.title).toBe('התור של דני')
    expect(first.headline).toBe('דני הניח מילה')
    expect(first.verdict).toBe('דני קיבל 11 נקודות.')
    expect(summarizeTurn(event({ player: 1 }), twoPeople).title).toBe('התור של רותי')
    expect(summarizeTurn(event({}), twoBots).title).toBe('התור של חתולי')
    expect(summarizeTurn(event({ player: 1 }), twoBots).title).toBe('התור של חתולון')
  })

  it('addresses the lone human in second person even when they sit in the second seat', () => {
    const botFirst: GameSetup = [{ kind: 'bot', difficulty: 'medium' }, { kind: 'human', name: 'דני' }]
    expect(summarizeTurn(event({ player: 1 }), botFirst).title).toBe('התור שלך')
    expect(summarizeTurn(event({ player: 0 }), botFirst).title).toBe('התור של חתולי')
  })

  it('lists cross-words, bonus squares, the pot and the full-rack bonus', () => {
    const turn = summarizeTurn(
      event({
        extraWords: ['דג', 'אל'],
        premiumCells: [{ row: 0, col: 0 }, { row: 1, col: 1 }],
        potWon: 12,
        score: 40,
        placed: Array.from({ length: 7 }, (_, i) => ({ row: 5, col: i })),
      }),
      solo,
    )
    expect(turn.extra).toBe('+ דג, אל')
    expect(turn.notes).toContain('2 משבצות בונוס')
    expect(turn.notes.some((n) => n.includes('הקופה') && n.includes('+12'))).toBe(true)
    expect(turn.notes.some((n) => n.includes('בונוס על כל 7'))).toBe(true)
    expect(turn.mood).toBe('cheer')
  })

  it('shows a steal as old word to new word, with the steal bonus', () => {
    const turn = summarizeTurn(event({ kind: 'steal', victimWord: 'דג', word: 'דגל', score: 26 }), solo)
    expect(turn.word).toBe('דג ← דגל')
    expect(turn.notes.some((n) => n.includes('בונוס גניבה'))).toBe(true)
    expect(turn.mood).toBe('cheer')
  })

  it('earns nothing for locks, exchanges and passes, and says so', () => {
    for (const kind of ['lock', 'exchange', 'pass'] as const) {
      const turn = summarizeTurn(event({ kind, score: 0, lockValue: 3, word: '' }), solo)
      expect(turn.points).toBeNull()
      expect(turn.word).toBeNull()
      expect(turn.verdict).toContain('בלי נקודות')
    }
    expect(summarizeTurn(event({ kind: 'lock', lockValue: 5 }), solo).notes).toEqual(['המשבצת סגורה ל־5 תורות'])
  })
})

describe('the after-turn popup colour', () => {
  it('is green when the turn scored, red when it was wasted, blue for a lock', () => {
    expect(summarizeTurn(event({ score: 11 }), solo).theme).toBe('green')
    expect(summarizeTurn(event({ kind: 'steal', score: 26 }), solo).theme).toBe('green')
    expect(summarizeTurn(event({ kind: 'pass', score: 0 }), solo).theme).toBe('red')
    expect(summarizeTurn(event({ kind: 'exchange', score: 0 }), solo).theme).toBe('red')
    expect(summarizeTurn(event({ kind: 'lock', lockValue: 3, score: 0 }), solo).theme).toBe('blue')
  })

  it('does not depend on who moved: the colour describes the turn, the side and picture say who', () => {
    expect(summarizeTurn(event({ player: 1, score: 11 }), solo).theme).toBe('green')
    expect(summarizeTurn(event({ player: 1, kind: 'pass', score: 0 }), twoPeople).theme).toBe('red')
  })
})

describe('the happy jingle', () => {
  it('plays when a person scores with a word, whichever seat they sit in, and only then', () => {
    expect(celebratesPlayer(event({ score: 11 }), solo)).toBe(true)
    expect(celebratesPlayer(event({ kind: 'steal', score: 26 }), solo)).toBe(true)
    expect(celebratesPlayer(event({ score: 0 }), solo)).toBe(false)
    expect(celebratesPlayer(event({ player: 1, score: 30 }), solo)).toBe(false) // the cat's move
    expect(celebratesPlayer(event({ player: 1, score: 30 }), twoPeople)).toBe(true)
    expect(celebratesPlayer(event({ score: 30 }), twoBots)).toBe(false)
    for (const kind of ['lock', 'exchange', 'pass'] as const) expect(celebratesPlayer(event({ kind, score: 0 }), solo)).toBe(false)
  })
})

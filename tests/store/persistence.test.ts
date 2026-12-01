import { describe, expect, it } from 'vitest'
import { mulberry32 } from '@/engine/rng'
import { createGame } from '@/engine/rules'
import { deserializeGame, serializeGame } from '@/store/persistence'
import { seatNames, type GameSetup } from '@/store/setup'

const setup: GameSetup = [{ kind: 'human', name: 'דני' }, { kind: 'bot', difficulty: 'hard' }]
const game = createGame(mulberry32(5), seatNames(setup))

/** The JSON of a save, edited the way an older version of the game would have written it. */
function oldSave(version: 1 | 2, difficulty: string | null): string {
  const payload = JSON.parse(serializeGame({ game, setup, startedAt: 123 }))
  delete payload.setup
  payload.v = version
  if (difficulty !== null) payload.difficulty = difficulty
  if (version === 1) {
    for (const p of payload.game.players) delete p.locksLeft
    delete payload.game.locks
  }
  return JSON.stringify(payload)
}

describe('saving a game', () => {
  it('round-trips the game together with who plays each seat', () => {
    const back = deserializeGame(serializeGame({ game, setup, startedAt: 123 }))
    expect(back).not.toBeNull()
    expect(back?.setup).toEqual(setup)
    expect(back?.startedAt).toBe(123)
    expect(back?.game.players[0].name).toBe('דני')
    expect(back?.game.layout.bonuses).toEqual(game.layout.bonuses)
  })

  it('still reads a version 2 save: the human in seat 0 against a cat of the saved difficulty', () => {
    const back = deserializeGame(oldSave(2, 'easy'))
    expect(back?.setup).toEqual([{ kind: 'human', name: 'דני' }, { kind: 'bot', difficulty: 'easy' }])
  })

  it('still reads a version 1 save and gives everyone a full set of locks', () => {
    const back = deserializeGame(oldSave(1, 'medium'))
    expect(back?.setup[1]).toEqual({ kind: 'bot', difficulty: 'medium' })
    expect(back?.game.players[0].locksLeft).toEqual([3, 3, 5])
    expect(back?.game.locks).toEqual([])
  })

  it('refuses anything that is not a usable save', () => {
    expect(deserializeGame('not json')).toBeNull()
    expect(deserializeGame('null')).toBeNull()
    expect(deserializeGame(oldSave(2, 'impossible'))).toBeNull()
    expect(deserializeGame(oldSave(2, null))).toBeNull()
    const badSetup = JSON.parse(serializeGame({ game, setup, startedAt: 1 }))
    badSetup.setup = [{ kind: 'human', name: 'x' }, { kind: 'bot', difficulty: 'impossible' }]
    expect(deserializeGame(JSON.stringify(badSetup))).toBeNull()
    const futureVersion = JSON.parse(serializeGame({ game, setup, startedAt: 1 }))
    futureVersion.v = 99
    expect(deserializeGame(JSON.stringify(futureVersion))).toBeNull()
  })
})

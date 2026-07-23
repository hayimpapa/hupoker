import { describe, it, expect } from 'vitest'
import {
  createInitialState,
  startHand,
  applyAction,
  legalActions,
  nextHand,
  STARTING_STACK,
  SMALL_BLIND,
  BIG_BLIND,
} from './gameEngine.js'

// Chips are conserved: the two stacks plus the pot always sum to 2000.
function totalChips(s) {
  return s.human.stack + s.ai.stack + s.pot
}

describe('startHand / blinds', () => {
  it('posts blinds and sets the button to act first pre-flop', () => {
    const s = createInitialState()
    expect(s.button).toBe('human')
    // Button posts small blind, other posts big blind.
    expect(s.human.bet).toBe(SMALL_BLIND)
    expect(s.ai.bet).toBe(BIG_BLIND)
    expect(s.pot).toBe(SMALL_BLIND + BIG_BLIND)
    expect(s.currentBet).toBe(BIG_BLIND)
    expect(s.toAct).toBe('human') // small blind acts first heads-up
    expect(s.human.hole).toHaveLength(2)
    expect(s.ai.hole).toHaveLength(2)
    expect(totalChips(s)).toBe(2 * STARTING_STACK)
  })

  it('alternates the button each hand', () => {
    let s = createInitialState()
    expect(s.button).toBe('human')
    s = nextHand(s)
    expect(s.button).toBe('ai')
  })
})

describe('legal actions', () => {
  it('offers call/raise/fold to the small blind pre-flop', () => {
    const s = createInitialState()
    const la = legalActions(s, 'human')
    expect(la.canFold).toBe(true)
    expect(la.canCall).toBe(true) // owes 10 to match the big blind
    expect(la.callAmount).toBe(SMALL_BLIND)
    expect(la.canCheck).toBe(false)
    expect(la.canRaise).toBe(true)
    expect(la.minRaiseTo).toBe(BIG_BLIND * 2) // 20 + 20
  })
})

describe('folding', () => {
  it('awards the pot to the other player immediately', () => {
    const s0 = createInitialState()
    const s = applyAction(s0, 'human', { type: 'fold' })
    expect(s.phase).toBe('handover')
    // AI wins the 30 in the pot -> AI 1000 + 30, human 990.
    expect(s.ai.stack).toBe(STARTING_STACK + SMALL_BLIND)
    expect(s.human.stack).toBe(STARTING_STACK - SMALL_BLIND)
    expect(s.pot).toBe(0)
    expect(totalChips(s)).toBe(2 * STARTING_STACK)
  })
})

describe('pre-flop betting flow', () => {
  it('SB call then BB check advances to the flop', () => {
    let s = createInitialState()
    s = applyAction(s, 'human', { type: 'call' }) // SB completes to 20
    expect(s.phase).toBe('betting')
    expect(s.street).toBe('preflop')
    expect(s.toAct).toBe('ai') // big blind has the option
    s = applyAction(s, 'ai', { type: 'check' })
    expect(s.street).toBe('flop')
    expect(s.community).toHaveLength(3)
    expect(s.pot).toBe(2 * BIG_BLIND)
    // Big blind (non-button) acts first on the flop.
    expect(s.toAct).toBe('ai')
    expect(totalChips(s)).toBe(2 * STARTING_STACK)
  })

  it('a raise re-opens the action for the opponent', () => {
    let s = createInitialState()
    s = applyAction(s, 'human', { type: 'raise', amount: 60 })
    expect(s.currentBet).toBe(60)
    expect(s.toAct).toBe('ai')
    const la = legalActions(s, 'ai')
    expect(la.callAmount).toBe(40) // ai had 20 in, owes 40 more
    s = applyAction(s, 'ai', { type: 'call' })
    // Both matched at 60, big blind already had its option used by calling a raise.
    expect(s.street).toBe('flop')
    expect(s.pot).toBe(120)
  })
})

describe('all-in for less is refunded', () => {
  it('returns uncalled chips when stacks differ', () => {
    let s = createInitialState()
    // Give AI a tiny stack so a shove is "for less". (This is an artificial
    // setup, so track the total chips in play from this point on.)
    s.ai.stack = 40 // already posted 20 as BB, so 40 behind
    const total = totalChips(s)
    // Human (SB) shoves everything.
    s = applyAction(s, 'human', { type: 'raise', amount: s.human.bet + s.human.stack })
    expect(s.toAct).toBe('ai')
    s = applyAction(s, 'ai', { type: 'call' }) // AI calls all-in for less
    // Hand runs out to showdown; chips are conserved and no negative stacks.
    expect(['showdown', 'gameover']).toContain(s.phase)
    expect(s.human.stack).toBeGreaterThanOrEqual(0)
    expect(s.ai.stack).toBeGreaterThanOrEqual(0)
    expect(s.pot).toBe(0) // pot fully distributed
    // AI could only ever win 60 (its 20 blind + 40 behind) doubled = 120.
    // The uncalled remainder of the human's shove must have been refunded.
    expect(s.human.stack + s.ai.stack).toBe(total)
  })
})

describe('full hand to showdown conserves chips', () => {
  it('plays check/call down to the river and awards a pot', () => {
    let s = createInitialState()
    s = applyAction(s, 'human', { type: 'call' })
    s = applyAction(s, 'ai', { type: 'check' }) // -> flop
    // Flop, turn, river: everyone checks.
    for (const street of ['flop', 'turn', 'river']) {
      s = applyAction(s, s.toAct, { type: 'check' })
      s = applyAction(s, s.toAct, { type: 'check' })
    }
    expect(['showdown', 'gameover']).toContain(s.phase)
    expect(s.revealAI).toBe(true)
    expect(s.result).toBeTruthy()
    expect(s.human.stack + s.ai.stack).toBe(2 * STARTING_STACK)
  })
})

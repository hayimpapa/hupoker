import { describe, it, expect } from 'vitest'
import { createInitialState, applyAction, legalActions } from './gameEngine.js'
import { decideAIAction } from './ai.js'

// Drive many full hands where the human always calls/checks and the AI uses
// its real decision logic. This shakes out crashes, illegal actions, and
// chip-conservation bugs across random deals.
describe('AI never produces an illegal action or loses chips', () => {
  it('survives 200 auto-played hands', () => {
    for (let hand = 0; hand < 200; hand++) {
      let s = createInitialState()
      let guard = 0
      while (s.phase === 'betting' && guard++ < 100) {
        const who = s.toAct
        if (who === 'ai') {
          const action = decideAIAction(s)
          const la = legalActions(s, 'ai')
          // The chosen action must be legal.
          if (action.type === 'check') expect(la.canCheck).toBe(true)
          if (action.type === 'call') expect(la.canCall).toBe(true)
          if (action.type === 'raise') expect(la.canRaise).toBe(true)
          s = applyAction(s, 'ai', action)
        } else {
          // Human calls if facing a bet, otherwise checks.
          const la = legalActions(s, 'human')
          s = applyAction(s, 'human', la.canCheck ? { type: 'check' } : { type: 'call' })
        }
      }
      expect(guard).toBeLessThan(100) // no infinite loop
      expect(s.human.stack).toBeGreaterThanOrEqual(0)
      expect(s.ai.stack).toBeGreaterThanOrEqual(0)
      expect(s.human.stack + s.ai.stack).toBe(2000)
    }
  })
})

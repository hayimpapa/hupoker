// Easy AI opponent.
//
// Design goal: BEATABLE and simple, not optimal. The AI looks only at its own
// cards (never peeks at yours), buckets its hand into weak / medium / strong,
// and follows a few fixed rules with a dash of randomness so it isn't fully
// predictable. It does not reason about pot odds or your tendencies.

import { evaluate, strengthTier } from './evaluator.js'
import { legalActions, BIG_BLIND } from './gameEngine.js'

const RANK_ORDER = '23456789TJQKA'
const rankIndex = (card) => RANK_ORDER.indexOf(card[0])

// Pre-flop we only have two cards, which isn't enough for the 5-card
// evaluator's categories, so use a tiny heuristic instead.
function preflopTier(hole) {
  const [a, b] = hole
  const pair = a[0] === b[0]
  const hasAce = a[0] === 'A' || b[0] === 'A'
  const bothHigh = rankIndex(a) >= 8 && rankIndex(b) >= 8 // both Ten or better
  if (pair) return rankIndex(a) >= 8 ? 'strong' : 'medium'
  if (bothHigh || hasAce) return 'medium'
  return 'weak'
}

// Bucket the AI's current holding into a strength tier.
export function aiTier(state) {
  if (state.community.length >= 3) {
    return strengthTier(evaluate([...state.ai.hole, ...state.community]))
  }
  return preflopTier(state.ai.hole)
}

// Pick a modest raise size (~half the pot), snapped to the legal range and
// rounded to a tidy multiple of the big blind.
function raiseTarget(state, la) {
  const half = Math.round((state.pot * 0.5) / BIG_BLIND) * BIG_BLIND
  let target = state.currentBet + Math.max(BIG_BLIND, half)
  target = Math.max(la.minRaiseTo, Math.min(la.maxRaiseTo, target))
  return target
}

// Decide the AI's action for the current state. Returns an action object
// ready to hand to applyAction: { type, amount? }.
export function decideAIAction(state) {
  const la = legalActions(state, 'ai')
  if (!la.canFold && !la.canCheck && !la.canCall) {
    // Not actually the AI's turn / nothing to do.
    return { type: 'check' }
  }

  const tier = aiTier(state)
  const toCall = la.callAmount || 0
  const facingBet = toCall > 0
  const r = Math.random()

  // Threshold for what counts as a "large" bet the medium hand will fold to:
  // roughly more than half the pot (and at least a big blind).
  const bigBetThreshold = Math.max(BIG_BLIND, Math.round(state.pot * 0.5))

  if (tier === 'strong') {
    // Raise most of the time, otherwise just call / check.
    if (la.canRaise && r < 0.6) return { type: 'raise', amount: raiseTarget(state, la) }
    if (facingBet && la.canCall) return { type: 'call' }
    return la.canCheck ? { type: 'check' } : { type: 'call' }
  }

  if (tier === 'medium') {
    if (!facingBet) {
      // Occasionally bet for value; usually check.
      if (la.canRaise && r < 0.25) return { type: 'raise', amount: raiseTarget(state, la) }
      return { type: 'check' }
    }
    // Facing a bet: call small ones, fold to big ones (with rare loose calls).
    if (toCall <= bigBetThreshold) return { type: 'call' }
    if (r < 0.1 && la.canCall) return { type: 'call' }
    return { type: 'fold' }
  }

  // Weak (high card): mostly fold to bets, but bluff now and then.
  if (!facingBet) {
    if (la.canRaise && r < 0.15) return { type: 'raise', amount: raiseTarget(state, la) } // bluff bet
    return { type: 'check' }
  }
  if (r < 0.15 && la.canCall) return { type: 'call' } // bluff-call
  return { type: 'fold' }
}

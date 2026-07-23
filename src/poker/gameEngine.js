// Heads-up (1v1) Texas Hold'em game engine.
//
// This module is pure game logic with NO React and NO UI. Every public
// function takes a game state and returns a NEW state (the input is never
// mutated), which makes it easy to test and easy to drive from React.
//
// Turn/position rules for heads-up:
//   - The "button" is the dealer. In heads-up the button posts the SMALL
//     blind and acts FIRST pre-flop.
//   - The other player posts the BIG blind and acts FIRST on every later
//     street (flop, turn, river).
//   - The button alternates every hand.

import { freshShuffledDeck } from './deck.js'
import { compareHands } from './evaluator.js'

export const STARTING_STACK = 1000
export const SMALL_BLIND = 10
export const BIG_BLIND = 20

const other = (who) => (who === 'human' ? 'ai' : 'human')

// A player who cannot afford the requested chips just puts in what they have.
function clamp(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n))
}

// ---------------------------------------------------------------------------
// State setup
// ---------------------------------------------------------------------------

// Brand new game: full stacks, first hand about to be dealt.
export function createInitialState() {
  const state = {
    human: newPlayer(),
    ai: newPlayer(),
    button: 'human', // human is the button/dealer for hand 1
    handNumber: 0,
    deck: [],
    community: [],
    pot: 0,
    street: 'preflop', // preflop | flop | turn | river | showdown
    currentBet: 0,
    lastRaise: BIG_BLIND,
    toAct: null, // 'human' | 'ai' | null
    phase: 'betting', // betting | showdown | handover | gameover
    revealAI: false,
    messages: [],
    result: null, // populated at showdown/handover for the UI
    winnerOverall: null,
  }
  state.human.stack = STARTING_STACK
  state.ai.stack = STARTING_STACK
  return startHand(state)
}

function newPlayer() {
  return {
    stack: STARTING_STACK,
    hole: [],
    bet: 0, // chips contributed on the CURRENT street
    folded: false,
    allIn: false,
    acted: false, // has the player acted since the last bet/raise?
  }
}

// Deal a fresh hand. Keeps stacks / button / handNumber; resets everything else.
export function startHand(prev) {
  const s = structuredClone(prev)
  s.handNumber += 1
  s.deck = freshShuffledDeck()
  s.community = []
  s.pot = 0
  s.currentBet = 0
  s.lastRaise = BIG_BLIND
  s.street = 'preflop'
  s.phase = 'betting'
  s.revealAI = false
  s.result = null
  s.messages = [`--- Hand #${s.handNumber} ---`]

  for (const who of ['human', 'ai']) {
    const p = s[who]
    p.hole = []
    p.bet = 0
    p.folded = false
    p.allIn = false
    p.acted = false
  }

  // Deal two hole cards to each player.
  s.human.hole = [s.deck.shift(), s.deck.shift()]
  s.ai.hole = [s.deck.shift(), s.deck.shift()]

  // Post blinds. Button = small blind, other = big blind.
  const sbWho = s.button
  const bbWho = other(s.button)
  postBlind(s, sbWho, SMALL_BLIND, 'small blind')
  postBlind(s, bbWho, BIG_BLIND, 'big blind')
  s.currentBet = Math.max(s.human.bet, s.ai.bet)

  // Small blind (button) acts first pre-flop.
  s.toAct = sbWho

  // If a blind put someone all-in, betting may already be closed.
  if (roundOver(s)) endBettingRound(s)
  return s
}

function postBlind(s, who, amount, label) {
  const p = s[who]
  const paid = clamp(amount, 0, p.stack)
  p.stack -= paid
  p.bet += paid
  s.pot += paid
  if (p.stack === 0) p.allIn = true
  s.messages.push(`${name(who)} posts ${label} (${paid}).`)
}

// Advance to a new hand (used after a hand finishes and nobody busted).
export function nextHand(prev) {
  const s = structuredClone(prev)
  s.button = other(s.button)
  return startHand(s)
}

// Reset to a brand new game (Play Again).
export function resetGame() {
  return createInitialState()
}

// ---------------------------------------------------------------------------
// Legal actions (used by both the UI and the AI)
// ---------------------------------------------------------------------------

export function legalActions(s, who) {
  const p = s[who]
  if (s.phase !== 'betting' || s.toAct !== who || p.folded || p.allIn) {
    return { canFold: false, canCheck: false, canCall: false, canRaise: false }
  }
  const toCall = clamp(s.currentBet - p.bet, 0, p.stack)
  const canCheck = toCall === 0
  const canCall = toCall > 0
  const maxRaiseTo = p.bet + p.stack // shove everything
  let minRaiseTo = s.currentBet + s.lastRaise
  // Player must have chips beyond the call to raise at all.
  const canRaise = p.stack > toCall
  if (minRaiseTo > maxRaiseTo) minRaiseTo = maxRaiseTo // only an all-in raise is possible

  return {
    canFold: true,
    canCheck,
    canCall,
    callAmount: toCall,
    canRaise,
    minRaiseTo,
    maxRaiseTo,
  }
}

// ---------------------------------------------------------------------------
// Applying an action
// ---------------------------------------------------------------------------

// action: { type: 'fold' | 'check' | 'call' | 'raise', amount? }
// For a raise, `amount` is the TOTAL bet the player is raising TO.
export function applyAction(prev, who, action) {
  const s = structuredClone(prev)
  if (s.phase !== 'betting' || s.toAct !== who) return s // ignore out-of-turn

  const p = s[who]

  switch (action.type) {
    case 'fold': {
      p.folded = true
      s.messages.push(`${name(who)} folds.`)
      endHandByFold(s, who)
      return s
    }
    case 'check': {
      p.acted = true
      s.messages.push(`${name(who)} checks.`)
      break
    }
    case 'call': {
      const toCall = clamp(s.currentBet - p.bet, 0, p.stack)
      putIn(s, who, toCall)
      p.acted = true
      s.messages.push(`${name(who)} calls ${toCall}.`)
      break
    }
    case 'raise': {
      const la = legalActions(s, who)
      const target = clamp(action.amount, la.minRaiseTo, la.maxRaiseTo)
      const add = clamp(target - p.bet, 0, p.stack)
      const prevBet = s.currentBet
      putIn(s, who, add)
      s.currentBet = Math.max(s.currentBet, p.bet)
      s.lastRaise = Math.max(s.lastRaise, s.currentBet - prevBet)
      p.acted = true
      // A raise re-opens the action for the opponent.
      s[other(who)].acted = false
      const verb = prevBet === 0 ? 'bets' : 'raises to'
      s.messages.push(`${name(who)} ${verb} ${p.bet}${p.allIn ? ' (all-in)' : ''}.`)
      break
    }
    default:
      return s
  }

  // Betting round bookkeeping.
  if (roundOver(s)) {
    endBettingRound(s)
  } else {
    s.toAct = whoActs(s)
  }
  return s
}

function putIn(s, who, amount) {
  const p = s[who]
  const paid = clamp(amount, 0, p.stack)
  p.stack -= paid
  p.bet += paid
  s.pot += paid
  if (p.stack === 0) p.allIn = true
}

// ---------------------------------------------------------------------------
// Betting-round flow
// ---------------------------------------------------------------------------

// Does this player still have a decision to make on the current street?
function needsToAct(s, who) {
  const p = s[who]
  const o = s[other(who)]
  if (p.folded || p.allIn) return false
  const toCall = s.currentBet - p.bet
  if (toCall > 0) return true // must call, raise, or fold
  // Player has matched the bet. They only get an option if the opponent
  // could still act (otherwise betting is closed).
  if (!p.acted && !o.folded && !o.allIn) return true
  return false
}

function roundOver(s) {
  return !needsToAct(s, 'human') && !needsToAct(s, 'ai')
}

// When the round is NOT over, exactly one player is left to act.
function whoActs(s) {
  if (needsToAct(s, 'human')) return 'human'
  if (needsToAct(s, 'ai')) return 'ai'
  return null
}

function endBettingRound(s) {
  refundUncalled(s)
  // Street contributions are already in the pot; clear them for the next street.
  s.human.bet = 0
  s.ai.bet = 0
  s.human.acted = false
  s.ai.acted = false
  s.currentBet = 0
  s.lastRaise = BIG_BLIND

  const activeAllIn =
    (!s.human.folded && s.human.allIn) || (!s.ai.folded && s.ai.allIn)

  if (s.street === 'river' || activeAllIn) {
    // No more betting possible: fill out the board and go to showdown.
    if (activeAllIn && s.community.length < 5) {
      s.messages.push('Both players are all-in — running out the board.')
    }
    while (s.community.length < 5) s.community.push(s.deck.shift())
    goToShowdown(s)
  } else {
    advanceStreet(s)
  }
}

// If one player bet more than the other could match (an all-in for less),
// return the uncalled remainder. On normal streets the bets are equal and
// this is a no-op.
function refundUncalled(s) {
  const diff = s.human.bet - s.ai.bet
  if (diff > 0) {
    s.human.stack += diff
    s.human.bet -= diff
    s.pot -= diff
    s.messages.push(`Uncalled ${diff} returned to ${name('human')}.`)
  } else if (diff < 0) {
    const amt = -diff
    s.ai.stack += amt
    s.ai.bet -= amt
    s.pot -= amt
    s.messages.push(`Uncalled ${amt} returned to ${name('ai')}.`)
  }
}

function advanceStreet(s) {
  if (s.street === 'preflop') {
    s.community.push(s.deck.shift(), s.deck.shift(), s.deck.shift())
    s.street = 'flop'
    s.messages.push(`Flop: ${s.community.slice(0, 3).join(' ')}`)
  } else if (s.street === 'flop') {
    s.community.push(s.deck.shift())
    s.street = 'turn'
    s.messages.push(`Turn: ${s.community[3]}`)
  } else if (s.street === 'turn') {
    s.community.push(s.deck.shift())
    s.street = 'river'
    s.messages.push(`River: ${s.community[4]}`)
  }
  s.phase = 'betting'
  // The player out of position (big blind / non-button) acts first post-flop.
  s.toAct = other(s.button)
}

// ---------------------------------------------------------------------------
// Ending a hand
// ---------------------------------------------------------------------------

function endHandByFold(s, folder) {
  const winner = other(folder)
  const won = s.pot
  s[winner].stack += s.pot
  s.pot = 0
  s.result = { winner, byFold: true, amount: won }
  s.messages.push(`${name(winner)} wins ${won} chips.`)
  s.phase = 'handover'
  s.toAct = null
  checkGameOver(s)
}

function goToShowdown(s) {
  s.street = 'showdown'
  s.revealAI = true
  const humanCards = [...s.human.hole, ...s.community]
  const aiCards = [...s.ai.hole, ...s.community]
  const { winner, handA, handB } = compareHands(humanCards, aiCards) // a=human, b=ai
  const pot = s.pot

  if (winner === 'a') {
    s.human.stack += pot
    s.messages.push(`${name('human')} wins ${pot} with ${handA.descr}.`)
    s.result = { winner: 'human', byFold: false, amount: pot, humanHand: handA.descr, aiHand: handB.descr }
  } else if (winner === 'b') {
    s.ai.stack += pot
    s.messages.push(`${name('ai')} wins ${pot} with ${handB.descr}.`)
    s.result = { winner: 'ai', byFold: false, amount: pot, humanHand: handA.descr, aiHand: handB.descr }
  } else {
    // Split pot; give any odd chip to the big blind (out of position).
    const half = Math.floor(pot / 2)
    const rem = pot - half * 2
    s.human.stack += half
    s.ai.stack += half
    if (rem) s[other(s.button)].stack += rem
    s.messages.push(`Split pot — both have ${handA.descr}.`)
    s.result = { winner: 'tie', byFold: false, amount: pot, humanHand: handA.descr, aiHand: handB.descr }
  }
  s.pot = 0
  s.phase = 'showdown'
  s.toAct = null
  checkGameOver(s)
}

function checkGameOver(s) {
  if (s.human.stack <= 0 || s.ai.stack <= 0) {
    s.phase = 'gameover'
    s.winnerOverall = s.human.stack > 0 ? 'human' : 'ai'
  }
}

// ---------------------------------------------------------------------------
// Naming helpers
// ---------------------------------------------------------------------------

function name(who) {
  return who === 'human' ? 'You' : 'AI Opponent'
}

export { other as opponentOf }

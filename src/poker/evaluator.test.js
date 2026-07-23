import { describe, it, expect } from 'vitest'
import { evaluate, compareHands, strengthTier } from './evaluator.js'

describe('evaluate', () => {
  it('names a flush correctly', () => {
    const hand = evaluate(['As', 'Ks', 'Qs', 'Js', '9s', '2d', '3c'])
    expect(hand.name).toBe('Flush')
  })

  it('names a full house correctly', () => {
    const hand = evaluate(['Ah', 'Ad', 'As', 'Kh', 'Kd'])
    expect(hand.name).toBe('Full House')
  })

  it('names a pair correctly', () => {
    const hand = evaluate(['Ah', 'Ad', '7s', '4c', '2d'])
    expect(hand.name).toBe('Pair')
  })

  it('names high card correctly', () => {
    const hand = evaluate(['Ah', 'Kd', '9s', '4c', '2d'])
    expect(hand.name).toBe('High Card')
  })
})

describe('compareHands', () => {
  it('a stronger category beats a weaker one', () => {
    // A flush vs a pair, sharing a board.
    const board = ['9s', '4c', '2d']
    const flush = ['As', 'Ks', 'Qs', 'Js', ...board] // note: use spades to force flush
    const pair = ['Ah', 'Ad', ...board]
    const { winner } = compareHands(flush, pair)
    expect(winner).toBe('a')
  })

  it('detects a tie when both play the same board', () => {
    // Both players hold nothing better than the board; best hand is the board.
    const board = ['As', 'Ks', 'Qs', 'Js', 'Ts'] // royal flush on the board
    const a = ['2d', '3c', ...board]
    const b = ['4h', '5h', ...board]
    const { winner } = compareHands(a, b)
    expect(winner).toBe('tie')
  })

  it('higher kicker wins with equal pairs', () => {
    const board = ['Ad', 'Kc', '7s', '2h', '3d']
    const a = ['Ah', 'Qh'] // pair of aces, Q kicker
    const b = ['As', 'Jh'] // pair of aces, J kicker
    const { winner } = compareHands([...a, ...board], [...b, ...board])
    expect(winner).toBe('a')
  })
})

describe('strengthTier', () => {
  it('classifies high card as weak', () => {
    expect(strengthTier(evaluate(['Ah', 'Kd', '9s', '4c', '2d']))).toBe('weak')
  })
  it('classifies a pair as medium', () => {
    expect(strengthTier(evaluate(['Ah', 'Ad', '9s', '4c', '2d']))).toBe('medium')
  })
  it('classifies two pair as strong', () => {
    expect(strengthTier(evaluate(['Ah', 'Ad', '9s', '9c', '2d']))).toBe('strong')
  })
  it('classifies a flush as strong', () => {
    expect(strengthTier(evaluate(['As', 'Ks', 'Qs', 'Js', '9s']))).toBe('strong')
  })
})

// Thin wrapper around the `pokersolver` library so the rest of the app never
// touches the library directly. This makes it easy to swap evaluators later
// and keeps our own vocabulary ("strength tier") in one place.
//
// pokersolver is a CommonJS module; this import shape works under Vite/ESM.
import pkg from 'pokersolver'
const { Hand } = pkg

// Evaluate the best 5-card hand from any 5-7 cards.
// Returns the pokersolver Hand object, which has:
//   .name  -> e.g. "Two Pair", "Flush", "Pair", "High Card"
//   .descr -> e.g. "Two Pair, A's & K's"
//   .rank  -> numeric category (higher = better category)
export function evaluate(cards) {
  return Hand.solve(cards)
}

// Given two sets of cards, return the result of a showdown.
// Returns { winner: 'a' | 'b' | 'tie', handA, handB }.
export function compareHands(cardsA, cardsB) {
  const handA = evaluate(cardsA)
  const handB = evaluate(cardsB)
  const winners = Hand.winners([handA, handB])
  let winner
  if (winners.length === 2) {
    winner = 'tie'
  } else if (winners[0] === handA) {
    winner = 'a'
  } else {
    winner = 'b'
  }
  return { winner, handA, handB }
}

// Map a pokersolver hand category to a coarse strength tier the easy AI uses.
// pokersolver .name strings, from weakest to strongest:
//   High Card, Pair, Two Pair, Three of a Kind, Straight, Flush,
//   Full House, Four of a Kind, Straight Flush, Royal Flush
//
// Tiers:
//   'weak'   -> high card only
//   'medium' -> one pair
//   'strong' -> two pair or better
export function strengthTier(hand) {
  const name = hand.name
  if (name === 'High Card') return 'weak'
  if (name === 'Pair') return 'medium'
  return 'strong'
}

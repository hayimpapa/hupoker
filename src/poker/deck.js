// Deck creation, shuffling, and dealing.
//
// Cards are represented as 2-character strings that pokersolver understands:
//   rank + suit, e.g. "As" = Ace of spades, "Td" = Ten of diamonds, "2c".
// Ranks: 2 3 4 5 6 7 8 9 T J Q K A
// Suits: s (spades) h (hearts) d (diamonds) c (clubs)

export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A']
export const SUITS = ['s', 'h', 'd', 'c']

// Build a fresh, ordered 52-card deck.
export function createDeck() {
  const deck = []
  for (const rank of RANKS) {
    for (const suit of SUITS) {
      deck.push(rank + suit)
    }
  }
  return deck
}

// Return a NEW shuffled array (Fisher-Yates). Does not mutate the input.
export function shuffle(deck) {
  const out = deck.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// Convenience: a fresh shuffled deck ready to deal from.
export function freshShuffledDeck() {
  return shuffle(createDeck())
}

// Deal `count` cards from the TOP of the deck.
// Returns { cards, deck } where deck is the remaining cards (new array).
export function deal(deck, count) {
  const cards = deck.slice(0, count)
  const rest = deck.slice(count)
  return { cards, deck: rest }
}

// Human-friendly names for display and messages.
export const SUIT_SYMBOLS = { s: '♠', h: '♥', d: '♦', c: '♣' }
export const RANK_NAMES = {
  2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven',
  8: 'Eight', 9: 'Nine', T: 'Ten', J: 'Jack', Q: 'Queen', K: 'King', A: 'Ace',
}

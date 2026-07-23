import { SUIT_SYMBOLS } from '../poker/deck.js'

// A single playing card. Pass a card string like "As", or set faceDown to
// show the patterned back (used for the AI's hole cards before showdown).
export default function Card({ card, faceDown, small }) {
  const cls = `card${small ? ' card-small' : ''}`

  if (faceDown || !card) {
    return <div className={`${cls} card-back`} aria-label="face-down card" />
  }

  const rank = card[0]
  const suit = card[1]
  const isRed = suit === 'h' || suit === 'd'
  const label = rank === 'T' ? '10' : rank

  return (
    <div className={`${cls} ${isRed ? 'red' : 'black'}`} aria-label={`${label} of ${suit}`}>
      <span className="card-rank">{label}</span>
      <span className="card-suit">{SUIT_SYMBOLS[suit]}</span>
    </div>
  )
}

// A row of face-down cards used as a placeholder when no cards are present.
export function EmptyCardSlot({ small }) {
  return <div className={`card card-empty${small ? ' card-small' : ''}`} />
}

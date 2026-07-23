import Card from './Card.jsx'

// Shows one player's name, chip stack, hole cards, current bet, and whether
// they hold the dealer button / are the one to act.
export default function PlayerArea({ label, player, faceDown, isButton, isToAct }) {
  return (
    <div className={`player-area${isToAct ? ' to-act' : ''}${player.folded ? ' folded' : ''}`}>
      <div className="player-header">
        <span className="player-name">
          {label}
          {isButton && <span className="dealer-button" title="Dealer button">D</span>}
        </span>
        <span className="player-stack">{player.stack} chips</span>
      </div>

      <div className="hole-cards">
        {player.hole.length === 0 ? (
          <>
            <Card faceDown />
            <Card faceDown />
          </>
        ) : (
          player.hole.map((c, i) => <Card key={i} card={c} faceDown={faceDown} />)
        )}
      </div>

      <div className="player-bet-row">
        {player.bet > 0 && <span className="player-bet">bet {player.bet}</span>}
        {player.allIn && !player.folded && <span className="tag tag-allin">ALL-IN</span>}
        {player.folded && <span className="tag tag-folded">FOLDED</span>}
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import {
  createInitialState,
  applyAction,
  legalActions,
  nextHand,
  resetGame,
} from './poker/gameEngine.js'
import { decideAIAction } from './poker/ai.js'
import Card, { EmptyCardSlot } from './components/Card.jsx'
import PlayerArea from './components/PlayerArea.jsx'
import Controls from './components/Controls.jsx'
import MessageLog from './components/MessageLog.jsx'

export default function App() {
  const [state, setState] = useState(createInitialState)

  const humanTurn = state.phase === 'betting' && state.toAct === 'human'
  const aiTurn = state.phase === 'betting' && state.toAct === 'ai'

  // Let the AI "think" for a beat, then act. Re-runs whenever the situation
  // changes (the key covers a new street where the AI acts twice in a row).
  const aiKey = `${state.phase}:${state.toAct}:${state.street}:${state.handNumber}`
  useEffect(() => {
    if (!aiTurn) return
    const delay = 500 + Math.random() * 500
    const id = setTimeout(() => {
      setState((s) => {
        if (s.phase === 'betting' && s.toAct === 'ai') {
          return applyAction(s, 'ai', decideAIAction(s))
        }
        return s
      })
    }, delay)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiKey])

  const handleHumanAction = (action) => {
    if (!humanTurn) return
    setState((s) => applyAction(s, 'human', action))
  }

  const handContinuing = state.phase === 'showdown' || state.phase === 'handover'
  const gameOver = state.phase === 'gameover'

  const la = legalActions(state, 'human')

  return (
    <div className="app">
      <header className="app-header">
        <h1>Heads-Up Hold'em</h1>
        <span className="subtitle">You vs. an easy AI</span>
      </header>

      <div className="table">
        <PlayerArea
          label="AI Opponent"
          player={state.ai}
          faceDown={!state.revealAI}
          isButton={state.button === 'ai'}
          isToAct={aiTurn}
        />

        <div className="table-center">
          <div className="pot">Pot: {state.pot}</div>
          <div className="community">
            {Array.from({ length: 5 }).map((_, i) =>
              state.community[i] ? (
                <Card key={i} card={state.community[i]} />
              ) : (
                <EmptyCardSlot key={i} />
              ),
            )}
          </div>
          <div className="street-label">{streetLabel(state)}</div>
        </div>

        <PlayerArea
          label="You"
          player={state.human}
          faceDown={false}
          isButton={state.button === 'human'}
          isToAct={humanTurn}
        />
      </div>

      <div className="action-zone">
        {gameOver ? (
          <div className="banner banner-gameover">
            <div className="banner-title">
              {state.winnerOverall === 'human' ? '🏆 You win the game!' : '💀 Game over — the AI busted you.'}
            </div>
            <button className="btn btn-primary" onClick={() => setState(resetGame())}>
              Play Again
            </button>
          </div>
        ) : handContinuing ? (
          <div className="banner">
            <div className="banner-title">{resultLine(state)}</div>
            <button className="btn btn-primary" onClick={() => setState((s) => nextHand(s))}>
              Next Hand
            </button>
          </div>
        ) : humanTurn ? (
          <Controls la={la} onAction={handleHumanAction} disabled={false} />
        ) : (
          <div className="thinking">AI is thinking…</div>
        )}
      </div>

      <MessageLog messages={state.messages} />

      <footer className="app-footer">
        Chips reset when you reload the page. Blinds {`${10}/${20}`}.
      </footer>
    </div>
  )
}

function streetLabel(state) {
  switch (state.street) {
    case 'preflop':
      return 'Pre-flop'
    case 'flop':
      return 'Flop'
    case 'turn':
      return 'Turn'
    case 'river':
      return 'River'
    case 'showdown':
      return 'Showdown'
    default:
      return ''
  }
}

function resultLine(state) {
  const r = state.result
  if (!r) return ''
  if (r.byFold) {
    return r.winner === 'human' ? `You win ${r.amount} (opponent folded).` : `AI wins ${r.amount} (you folded).`
  }
  if (r.winner === 'tie') return `Split pot — both have ${r.humanHand}.`
  if (r.winner === 'human') return `You win ${r.amount} with ${r.humanHand}!`
  return `AI wins ${r.amount} with ${r.aiHand}. You had ${r.humanHand}.`
}

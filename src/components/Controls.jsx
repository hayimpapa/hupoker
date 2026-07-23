import { useEffect, useState } from 'react'
import { BIG_BLIND } from '../poker/gameEngine.js'

// The human's action bar. `la` is the legalActions() result for the human.
export default function Controls({ la, onAction, disabled }) {
  const [raiseTo, setRaiseTo] = useState(la.minRaiseTo || 0)

  // Keep the raise amount in range whenever the legal range changes.
  useEffect(() => {
    if (!la.canRaise) return
    setRaiseTo((v) => Math.min(Math.max(v, la.minRaiseTo), la.maxRaiseTo))
  }, [la.minRaiseTo, la.maxRaiseTo, la.canRaise])

  const step = BIG_BLIND
  const clampRaise = (v) => {
    if (!la.canRaise) return 0
    return Math.min(la.maxRaiseTo, Math.max(la.minRaiseTo, v))
  }

  return (
    <div className="controls">
      <div className="action-buttons">
        <button
          className="btn btn-fold"
          disabled={disabled || !la.canFold}
          onClick={() => onAction({ type: 'fold' })}
        >
          Fold
        </button>

        {la.canCheck ? (
          <button
            className="btn btn-check"
            disabled={disabled}
            onClick={() => onAction({ type: 'check' })}
          >
            Check
          </button>
        ) : (
          <button
            className="btn btn-call"
            disabled={disabled || !la.canCall}
            onClick={() => onAction({ type: 'call' })}
          >
            Call {la.callAmount}
          </button>
        )}

        <button
          className="btn btn-raise"
          disabled={disabled || !la.canRaise}
          onClick={() => onAction({ type: 'raise', amount: clampRaise(raiseTo) })}
        >
          {la.callAmount > 0 ? 'Raise to' : 'Bet'}
          {la.canRaise ? ` ${clampRaise(raiseTo)}` : ''}
        </button>
      </div>

      {la.canRaise && (
        <div className="raise-controls">
          <button
            className="btn btn-step"
            disabled={disabled}
            onClick={() => setRaiseTo((v) => clampRaise(v - step))}
          >
            −
          </button>
          <input
            className="raise-slider"
            type="range"
            min={la.minRaiseTo}
            max={la.maxRaiseTo}
            step={step}
            value={clampRaise(raiseTo)}
            disabled={disabled}
            onChange={(e) => setRaiseTo(clampRaise(Number(e.target.value)))}
          />
          <button
            className="btn btn-step"
            disabled={disabled}
            onClick={() => setRaiseTo((v) => clampRaise(v + step))}
          >
            +
          </button>
          <button
            className="btn btn-step"
            disabled={disabled}
            onClick={() => setRaiseTo(la.maxRaiseTo)}
            title="Go all-in"
          >
            Max
          </button>
        </div>
      )}
    </div>
  )
}

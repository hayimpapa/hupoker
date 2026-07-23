import { useEffect, useRef } from 'react'

// Scrolling text log of everything that has happened this hand.
export default function MessageLog({ messages }) {
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages])

  return (
    <div className="message-log" role="log" aria-live="polite">
      {messages.map((m, i) => (
        <div
          key={i}
          className={`log-line${m.startsWith('---') ? ' log-hand' : ''}`}
        >
          {m}
        </div>
      ))}
      <div ref={endRef} />
    </div>
  )
}

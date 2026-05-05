import { useEffect, useRef } from 'react'
import type { LogEntry } from '../../lib/websocket'

interface LogPanelProps {
  messages: LogEntry[]
  onClear: () => void
}

const SOURCE_LABEL: Record<string, string> = { fw: 'FW', ws: 'WS', err: 'ERR' }
const SOURCE_COLOR: Record<string, string> = { fw: '#3c3', ws: '#5af', err: '#f66' }

function fmtTime(ts: number): string {
  const d = new Date(ts)
  const h = String(d.getHours()).padStart(2, '0')
  const m = String(d.getMinutes()).padStart(2, '0')
  const s = String(d.getSeconds()).padStart(2, '0')
  return `${h}:${m}:${s}`
}

export function LogPanel({ messages, onClear }: LogPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const prevLen = useRef(0)

  useEffect(() => {
    if (messages.length !== prevLen.current && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
    prevLen.current = messages.length
  }, [messages])

  return (
    <div className="log-container">
      <div ref={scrollRef} className="log-scroll">
        {messages.length === 0 ? (
          <span className="log-empty">nessun messaggio</span>
        ) : (
          messages.map(entry => (
            <div key={entry.id} className="log-line">
              <span className="log-ts">{fmtTime(entry.ts)}</span>
              <span
                className="log-source"
                style={{ color: SOURCE_COLOR[entry.source] }}
              >
                {SOURCE_LABEL[entry.source]}
              </span>
              <span className="log-text">{entry.text}</span>
            </div>
          ))
        )}
      </div>
      <button className="log-clear-btn" onClick={onClear} title="Svuota log">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-1 14H6L5 6" />
          <path d="M10 11v6M14 11v6" />
          <path d="M9 6V4h6v2" />
        </svg>
      </button>
    </div>
  )
}

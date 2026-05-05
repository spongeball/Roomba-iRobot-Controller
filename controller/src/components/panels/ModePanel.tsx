import { useRef } from 'react'
import { SciMode, MODE_LABELS, MODE_COLORS, reachableModes, commandToMode } from '../../lib/sci-mode'

interface ModePanelProps {
  currentMode: SciMode
  sendCommand: (commands: number[]) => void
}

const MODES: SciMode[] = ['off', 'passive', 'safe', 'full']

const MODE_SHORT_DESC: Record<SciMode, string> = {
  unknown: 'Stato non noto',
  off:     'Solo [128]',
  passive: 'Sensori, tasti fisici OK',
  safe:    'Controllo + safety',
  full:    'Controllo totale',
}

export function ModePanel({ currentMode, sendCommand }: ModePanelProps) {
  const flashRef = useRef<Record<SciMode, HTMLDivElement | null>>({
    unknown: null, off: null, passive: null, safe: null, full: null,
  })

  const reachable = reachableModes(currentMode)

  const handleModeClick = (target: SciMode) => {
    const cmd = commandToMode(currentMode, target)
    if (cmd === null) return
    sendCommand([cmd])

    const el = flashRef.current[target]
    if (el) {
      el.classList.remove('flash')
      void el.offsetWidth
      el.classList.add('flash')
      el.addEventListener('animationend', () => el.classList.remove('flash'), { once: true })
    }
  }

  const inDriveMode = currentMode === 'safe' || currentMode === 'full'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="mode-cards">
        {MODES.map(mode => {
          const isCurrent   = mode === currentMode
          const isReachable = reachable.includes(mode)
          const isOff       = mode === 'off'

          const classes = [
            'mode-card',
            MODE_COLORS[mode],
            isCurrent    ? 'current'    : '',
            !isCurrent && isReachable && !isOff ? 'reachable'   : '',
            !isCurrent && (!isReachable || isOff) ? 'unreachable' : '',
          ].filter(Boolean).join(' ')

          return (
            <div
              key={mode}
              className={classes}
              ref={el => { flashRef.current[mode] = el }}
              onClick={!isCurrent && isReachable && !isOff ? () => handleModeClick(mode) : undefined}
              title={isOff ? 'Non raggiungibile via seriale' : undefined}
            >
              <div className="mode-card-name">{MODE_LABELS[mode]}</div>
              <div className="mode-card-desc">{MODE_SHORT_DESC[mode]}</div>
            </div>
          )
        })}
      </div>

      <div className="mode-actions">
        <button
          className="primary"
          onClick={() => sendCommand([128])}
          title="Start [128] → Passive"
        >
          Start
        </button>
        <button
          disabled={!inDriveMode}
          onClick={() => sendCommand([135])}
          title="Clean [135] → Passive"
        >
          Clean
        </button>
        <button
          disabled={!inDriveMode}
          onClick={() => sendCommand([134])}
          title="Spot [134] → Passive"
        >
          Spot
        </button>
        <button
          disabled={!inDriveMode}
          onClick={() => sendCommand([136])}
          title="Max [136] → Passive"
        >
          Max
        </button>
        <button
          disabled={!inDriveMode}
          onClick={() => sendCommand([143])}
          title="Force-Seeking-Dock [143]"
        >
          Dock
        </button>
      </div>
    </div>
  )
}

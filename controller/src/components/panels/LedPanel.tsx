import { useState } from 'react'
import { SciMode } from '../../lib/sci-mode'

interface LedPanelProps {
  currentMode: SciMode
  sendCommand: (commands: number[]) => void
}

interface LedState {
  spot: boolean
  clean: boolean
  max: boolean
  dirt: boolean
  color: number
  intensity: number
}

function buildLedCommand(s: LedState): number[] {
  const bits = (s.spot ? 0x01 : 0) | (s.clean ? 0x02 : 0) | (s.max ? 0x04 : 0) | (s.dirt ? 0x08 : 0)
  return [139, bits, s.color, s.intensity]
}

const LED_BUTTONS: { key: keyof Pick<LedState, 'spot' | 'clean' | 'max' | 'dirt'>; label: string }[] = [
  { key: 'spot',  label: 'Batteria' },
  { key: 'clean', label: 'Spot'     },
  { key: 'max',   label: 'Dock'     },
  { key: 'dirt',  label: 'Warning'  },
]

export function LedPanel({ currentMode, sendCommand }: LedPanelProps) {
  const [leds, setLeds] = useState<LedState>({
    spot: false, clean: false, max: false, dirt: false,
    color: 0, intensity: 128,
  })

  const disabled = currentMode !== 'safe' && currentMode !== 'full'

  const update = (patch: Partial<LedState>) => {
    const next = { ...leds, ...patch }
    setLeds(next)
    sendCommand(buildLedCommand(next))
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div className="btn-row">
        {LED_BUTTONS.map(({ key, label }) => (
          <button
            key={key}
            className={leds[key] ? 'active' : ''}
            disabled={disabled}
            onClick={() => update({ [key]: !leds[key] })}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="slider-row">
        <label>Colore</label>
        <input
          type="range"
          min={0} max={255}
          value={leds.color}
          disabled={disabled}
          onChange={e => update({ color: Number(e.target.value) })}
          style={{ accentColor: `rgb(${leds.color}, ${255 - leds.color}, 0)` }}
        />
        <span className="val"
          style={{ color: `rgb(${leds.color}, ${255 - leds.color}, 0)` }}
        >
          {leds.color === 0 ? 'verde' : leds.color === 255 ? 'rosso' : leds.color}
        </span>
      </div>

      <div className="slider-row">
        <label>Intensità</label>
        <input
          type="range"
          min={0} max={255}
          value={leds.intensity}
          disabled={disabled}
          onChange={e => update({ intensity: Number(e.target.value) })}
        />
        <span className="val">{leds.intensity}</span>
      </div>

      <div className="btn-row">
        <button
          onClick={() => sendCommand([141, 1])}
          disabled={disabled}
          title="Suona canzone 1 (HONK)"
        >
          Honk
        </button>
        <button
          onClick={() => sendCommand([141, 2])}
          disabled={disabled}
          title="Suona canzone 2 (sirena)"
        >
          Sirena
        </button>
      </div>
    </div>
  )
}

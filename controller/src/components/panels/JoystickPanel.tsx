import { useState } from 'react'
import { Joystick } from '../Joystick'
import { drivePwm } from '../../lib/drive'
import { SciMode } from '../../lib/sci-mode'

interface JoystickPanelProps {
  currentMode: SciMode
  sendCommand: (commands: number[]) => void
}

export function JoystickPanel({ currentMode, sendCommand }: JoystickPanelProps) {
  const [speed, setSpeed] = useState(100)

  const disabled = currentMode !== 'safe' && currentMode !== 'full'

  const handleMove = (rightPwm: number, leftPwm: number) => {
    const scale = speed / 255
    sendCommand(drivePwm(
      Math.round(rightPwm * scale),
      Math.round(leftPwm  * scale),
    ))
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
      {disabled && (
        <p style={{ fontSize: '0.75em', color: '#666', margin: 0 }}>
          Richiede Safe o Full
        </p>
      )}

      <div className="slider-row" style={{ width: '100%' }}>
        <label>Velocità</label>
        <input
          type="range"
          min={10}
          max={255}
          value={speed}
          onChange={e => setSpeed(Number(e.target.value))}
          disabled={disabled}
        />
        <span className="val">{speed}</span>
      </div>

      <Joystick onMove={handleMove} size={160} disabled={disabled} />
    </div>
  )
}

import { useState } from 'react'
import { SciMode } from '../../lib/sci-mode'

interface MotorPanelProps {
  currentMode: SciMode
  sendCommand: (commands: number[]) => void
}

interface MotorState {
  sideBrush: boolean
  vacuum: boolean
  mainBrush: boolean
  sideBrushCcw: boolean
  mainBrushOutward: boolean
}

function motorByte(s: MotorState): number {
  return (s.sideBrush ? 0x01 : 0)
    | (s.vacuum ? 0x02 : 0)
    | (s.mainBrush ? 0x04 : 0)
    | (s.sideBrushCcw ? 0x08 : 0)
    | (s.mainBrushOutward ? 0x10 : 0)
}

export function MotorPanel({ currentMode, sendCommand }: MotorPanelProps) {
  const [motors, setMotors] = useState<MotorState>({
    sideBrush: false,
    vacuum: false,
    mainBrush: false,
    sideBrushCcw: false,
    mainBrushOutward: false,
  })

  const disabled = currentMode !== 'safe' && currentMode !== 'full'

  const update = (patch: Partial<MotorState>) => {
    const next = { ...motors, ...patch }
    setMotors(next)
    sendCommand([138, motorByte(next)])
  }

  const ToggleBtn = ({
    label, active, onClick, title,
  }: { label: string; active: boolean; onClick: () => void; title?: string }) => (
    <button
      className={active ? 'active' : ''}
      onClick={onClick}
      disabled={disabled}
      title={title}
      style={{ flex: '1 1 auto' }}
    >
      {label}
    </button>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {disabled && (
        <p style={{ fontSize: '0.75em', color: '#666', margin: 0 }}>
          Richiede Safe o Full
        </p>
      )}

      <div className="btn-row">
        <ToggleBtn
          label={`Side Brush ${motors.sideBrush ? 'ON' : 'OFF'}`}
          active={motors.sideBrush}
          onClick={() => update({ sideBrush: !motors.sideBrush })}
        />
        <ToggleBtn
          label={motors.sideBrushCcw ? '↺ CCW' : '↻ CW'}
          active={motors.sideBrushCcw}
          onClick={() => update({ sideBrushCcw: !motors.sideBrushCcw })}
          title="Direzione spazzola laterale"
        />
      </div>

      <div className="btn-row">
        <ToggleBtn
          label={`Vacuum ${motors.vacuum ? 'ON' : 'OFF'}`}
          active={motors.vacuum}
          onClick={() => update({ vacuum: !motors.vacuum })}
        />
      </div>

      <div className="btn-row">
        <ToggleBtn
          label={`Main Brush ${motors.mainBrush ? 'ON' : 'OFF'}`}
          active={motors.mainBrush}
          onClick={() => update({ mainBrush: !motors.mainBrush })}
        />
        <ToggleBtn
          label={motors.mainBrushOutward ? '↺ Out' : '↻ In'}
          active={motors.mainBrushOutward}
          onClick={() => update({ mainBrushOutward: !motors.mainBrushOutward })}
          title="Direzione spazzola principale"
        />
      </div>

      <div className="btn-row">
        <button
          className="danger"
          disabled={disabled}
          onClick={() => {
            const off: MotorState = {
              sideBrush: false, vacuum: false, mainBrush: false,
              sideBrushCcw: false, mainBrushOutward: false,
            }
            setMotors(off)
            sendCommand([138, 0])
          }}
        >
          Stop tutti
        </button>
      </div>
    </div>
  )
}

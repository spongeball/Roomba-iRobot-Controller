import { useState, useRef } from 'react'

interface JoystickProps {
  onMove: (rightPwm: number, leftPwm: number) => void
  size?: number
  disabled?: boolean
}

export function Joystick({ onMove, size = 180, disabled = false }: JoystickProps) {
  const [active, setActive] = useState(false)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const baseRef = useRef<HTMLDivElement>(null)

  const handleRadius = size * 0.42
  const knobSize = size * 0.28

  const handlePointerDown = (e: React.PointerEvent) => {
    if (disabled) return
    e.preventDefault()
    setActive(true)
    baseRef.current?.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!active || !baseRef.current) return
    e.preventDefault()

    const rect = baseRef.current.getBoundingClientRect()
    let x = e.clientX - (rect.left + rect.width / 2)
    let y = e.clientY - (rect.top + rect.height / 2)

    const dist = Math.sqrt(x * x + y * y)
    if (dist > handleRadius) {
      x = (x / dist) * handleRadius
      y = (y / dist) * handleRadius
    }

    const nx = Math.round((x / handleRadius) * 255)
    const ny = Math.round((-y / handleRadius) * 255)

    const left  = Math.max(-255, Math.min(255, ny + nx))
    const right = Math.max(-255, Math.min(255, ny - nx))

    setPos({ x, y })
    onMove(right, left)
  }

  const handlePointerUp = () => {
    setActive(false)
    setPos({ x: 0, y: 0 })
    onMove(0, 0)
  }

  return (
    <div className="joystick-wrapper">
      <div
        ref={baseRef}
        className={`joystick-base${active ? ' active' : ''}${disabled ? '' : ''}`}
        style={{
          width: size,
          height: size,
          opacity: disabled ? 0.35 : 1,
          cursor: disabled ? 'not-allowed' : undefined,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className="joystick-ring" />
        <div className="joystick-line-v" />
        <div className="joystick-line-h" />
        <div
          className="joystick-handle"
          style={{
            width: knobSize,
            height: knobSize,
            left: '50%',
            top: '50%',
            transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))`,
          }}
        />
      </div>
    </div>
  )
}

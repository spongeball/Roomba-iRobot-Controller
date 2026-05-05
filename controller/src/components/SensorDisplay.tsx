import { useRef, useEffect } from 'react'
import { SensorData } from '../lib/sensor-decode'

interface SensorDisplayProps {
  data: SensorData | null
}

const CHARGING_STATES = [
  'Non in carica', 'Ricondizionamento', 'Carica completa',
  'Ricarica lenta', 'In attesa', 'Errore carica'
]

function SensorValue({ value, alert = false }: { value: string; alert?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const prev = useRef<string>(value)

  useEffect(() => {
    if (prev.current !== value && ref.current) {
      ref.current.classList.remove('updated')
      void ref.current.offsetWidth
      ref.current.classList.add('updated')
    }
    prev.current = value
  }, [value])

  return (
    <span ref={ref} className={alert ? 'sv sv-alert' : 'sv'}>
      {value}
    </span>
  )
}

const NA = '—'

export function SensorDisplay({ data }: SensorDisplayProps) {
  const battPct = data && data.battery.capacity > 0
    ? Math.round((data.battery.level / data.battery.capacity) * 100)
    : null

  const bumpAlert  = !!(data?.bump.left || data?.bump.right)
  const cliffAlert = data ? Object.values(data.cliff).some(Boolean) : false
  const wdAlert    = !!(data?.wheeldrop.left || data?.wheeldrop.right || data?.wheeldrop.caster)

  return (
    <div className="sensor-display">
      {/* Batteria */}
      <div className="sensor-group">
        <div className="sensor-label">Batteria</div>
        <div className="sensor-row">
          <SensorValue value={battPct !== null ? `${battPct}%` : NA} />
          <span className="sk">Carica</span>
        </div>
        <div className="sensor-row">
          <SensorValue value={data ? `${(data.battery.voltage / 1000).toFixed(2)} V` : NA} />
          <span className="sk">Voltaggio</span>
        </div>
        <div className="sensor-row">
          <SensorValue value={data ? `${data.battery.current} mA` : NA} />
          <span className="sk">Corrente</span>
        </div>
        <div className="sensor-row">
          <SensorValue value={data ? `${data.battery.temp} °C` : NA} />
          <span className="sk">Temperatura</span>
        </div>
        <div className="sensor-row">
          <SensorValue value={data ? (CHARGING_STATES[data.battery.charging_state] ?? '?') : NA} />
          <span className="sk">Stato</span>
        </div>
      </div>

      {/* Bump / Wheeldrop */}
      <div className="sensor-group">
        <div className="sensor-label">Contatto</div>
        <div className="sensor-row">
          <SensorValue value={data ? (data.bump.left ? 'SÌ' : 'no') : NA} alert={!!data?.bump.left} />
          <span className="sk">Bump SX</span>
        </div>
        <div className="sensor-row">
          <SensorValue value={data ? (data.bump.right ? 'SÌ' : 'no') : NA} alert={!!data?.bump.right} />
          <span className="sk">Bump DX</span>
        </div>
        <div className="sensor-row">
          <SensorValue value={data ? (data.wheeldrop.left ? 'SÌ' : 'no') : NA} alert={!!data?.wheeldrop.left} />
          <span className="sk">Sollevata SX</span>
        </div>
        <div className="sensor-row">
          <SensorValue value={data ? (data.wheeldrop.right ? 'SÌ' : 'no') : NA} alert={!!data?.wheeldrop.right} />
          <span className="sk">Sollevata DX</span>
        </div>
        {(bumpAlert || wdAlert) && (
          <div style={{ fontSize: '0.65em', color: '#f88', marginTop: 2 }}>
            ⚠ Contatto rilevato
          </div>
        )}
      </div>

      {/* Cliff / Wall */}
      <div className="sensor-group">
        <div className="sensor-label">Pavimento</div>
        {[0, 1, 2, 3].map(i => (
          <div key={i} className="sensor-row">
            <SensorValue value={data ? (data.cliff[i] ? 'CLIFF' : 'ok') : NA} alert={!!data?.cliff[i]} />
            <span className="sk">Cliff {i}</span>
          </div>
        ))}
        <div className="sensor-row">
          <SensorValue value={data ? (data.wall ? 'SÌ' : 'no') : NA} />
          <span className="sk">Wall</span>
        </div>
        {cliffAlert && (
          <div style={{ fontSize: '0.65em', color: '#f88', marginTop: 2 }}>
            ⚠ Bordo rilevato
          </div>
        )}
      </div>

      {/* Sporco / Odometria */}
      <div className="sensor-group">
        <div className="sensor-label">Sporco + Odometria</div>
        <div className="sensor-row">
          <SensorValue value={data ? String(data.dirt.left) : NA} />
          <span className="sk">Dirt SX</span>
        </div>
        <div className="sensor-row">
          <SensorValue value={data ? String(data.dirt.right) : NA} />
          <span className="sk">Dirt DX</span>
        </div>
        <div className="sensor-row">
          <SensorValue value={data ? `${data.distance} mm` : NA} />
          <span className="sk">Distanza</span>
        </div>
        <div className="sensor-row">
          <SensorValue value={data ? String(data.angle) : NA} />
          <span className="sk">Angolo</span>
        </div>
      </div>
    </div>
  )
}

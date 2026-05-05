import { SciMode } from '../../lib/sci-mode'
import { SensorData } from '../../lib/sensor-decode'
import { SensorDisplay } from '../SensorDisplay'

interface SensorPanelProps {
  currentMode: SciMode
  sensorData: SensorData | null
  sendCommand: (commands: number[]) => void
}

export function SensorPanel({ currentMode, sensorData, sendCommand }: SensorPanelProps) {
  const canRequest = currentMode === 'passive' || currentMode === 'safe' || currentMode === 'full'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div className="btn-row">
        <button
          className="primary"
          disabled={!canRequest}
          onClick={() => sendCommand([142, 0])}
          title="Richiedi pacchetto sensori [142, 0]"
        >
          Aggiorna sensori
        </button>
      </div>
      <SensorDisplay data={sensorData} />
    </div>
  )
}

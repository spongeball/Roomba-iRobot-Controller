import { useState, useEffect } from 'react'
import { useWebSocket } from '../lib/websocket'
import { useGridLayout } from '../lib/grid-layout'
import { SensorData } from '../lib/sensor-decode'
import { SciMode } from '../lib/sci-mode'
import { Header } from './Header'
import { PanelGrid } from './PanelGrid'
import { ModePanel } from './panels/ModePanel'
import { MotorPanel } from './panels/MotorPanel'
import { JoystickPanel } from './panels/JoystickPanel'
import { LedPanel } from './panels/LedPanel'
import { SensorPanel } from './panels/SensorPanel'
import { LogPanel } from './panels/LogPanel'
import { NotesModal } from './modals/NotesModal'
import { LegendModal } from './modals/LegendModal'
import { WifiModal } from './modals/WifiModal'

type ModalType = 'notes' | 'legend' | 'wifi' | null

export function RoombaController() {
  const [sensorData, setSensorData] = useState<SensorData | null>(null)
  const [currentMode, setCurrentMode] = useState<SciMode>('unknown')
  const [openModal, setOpenModal] = useState<ModalType>(null)

  const { isConnected, sendCommand, messages, clearMessages } = useWebSocket({
    onSensorData: setSensorData,
    onModeChange: setCurrentMode,
  })

  const { panels, reorder, toggle, reset } = useGridLayout()

  // Warn before unload when connected
  useEffect(() => {
    if (!isConnected) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [isConnected])

  const hiddenPanels = panels.filter(p => !p.visible)

  const renderPanel = (id: string) => {
    switch (id) {
      case 'mode':
        return <ModePanel currentMode={currentMode} sendCommand={sendCommand} />
      case 'motor':
        return <MotorPanel currentMode={currentMode} sendCommand={sendCommand} />
      case 'joystick':
        return <JoystickPanel currentMode={currentMode} sendCommand={sendCommand} />
      case 'led':
        return <LedPanel currentMode={currentMode} sendCommand={sendCommand} />
      case 'sensor':
        return <SensorPanel currentMode={currentMode} sensorData={sensorData} sendCommand={sendCommand} />
      case 'log':
        return <LogPanel messages={messages} onClear={clearMessages} />
      default:
        return null
    }
  }

  return (
    <div className="app">
      <Header
        isConnected={isConnected}
        currentMode={currentMode}
        onOpenNotes={() => setOpenModal('notes')}
        onOpenLegend={() => setOpenModal('legend')}
        onOpenWifi={() => setOpenModal('wifi')}
        hiddenPanels={hiddenPanels}
        onRestorePanel={toggle}
        onResetLayout={reset}
      />

      <PanelGrid
        panels={panels}
        onReorder={reorder}
        onHide={toggle}
        getBadge={(id) => {
          const needsDrive = currentMode !== 'safe' && currentMode !== 'full'
          if (needsDrive && (id === 'motor' || id === 'joystick' || id === 'led')) {
            return 'Safe / Full'
          }
          return undefined
        }}
      >
        {renderPanel}
      </PanelGrid>

      {openModal === 'notes'  && <NotesModal  onClose={() => setOpenModal(null)} />}
      {openModal === 'legend' && <LegendModal onClose={() => setOpenModal(null)} />}
      {openModal === 'wifi'   && <WifiModal   onClose={() => setOpenModal(null)} />}
    </div>
  )
}

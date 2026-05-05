import { useState } from 'react'
import { Panel } from './Panel'
import type { PanelConfig } from '../lib/grid-layout'

export const PANEL_TITLES: Record<string, string> = {
  mode:     'Modalità SCI',
  motor:    'Motori Pulizia',
  joystick: 'Movimento',
  led:      'LED',
  sensor:   'Sensori',
  log:      'Log',
}

interface PanelGridProps {
  panels: PanelConfig[]
  onReorder: (fromId: string, toId: string) => void
  onHide: (id: string) => void
  getBadge?: (id: string) => string | undefined
  children: (id: string) => React.ReactNode
}

export function PanelGrid({ panels, onReorder, onHide, getBadge, children }: PanelGridProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dropTargetId, setDropTargetId] = useState<string | null>(null)

  const visible = [...panels]
    .filter(p => p.visible)
    .sort((a, b) => a.order - b.order)

  // Even order → left column, odd order → right column
  const left  = visible.filter(p => p.order % 2 === 0)
  const right = visible.filter(p => p.order % 2 === 1)

  const renderPanel = (p: PanelConfig) => (
    <Panel
      key={p.id}
      id={p.id}
      title={PANEL_TITLES[p.id] ?? p.id}
      badge={getBadge?.(p.id)}
      size={p.size}
      isDragging={draggingId === p.id}
      isDropTarget={dropTargetId === p.id}
      onHide={() => onHide(p.id)}
      onDragStart={(e) => {
        setDraggingId(p.id)
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', p.id)
      }}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        if (draggingId && draggingId !== p.id) setDropTargetId(p.id)
      }}
      onDragLeave={() => setDropTargetId(null)}
      onDrop={(e) => {
        e.preventDefault()
        const fromId = e.dataTransfer.getData('text/plain')
        if (fromId && fromId !== p.id) onReorder(fromId, p.id)
        setDraggingId(null)
        setDropTargetId(null)
      }}
    >
      {children(p.id)}
    </Panel>
  )

  return (
    <div className="panel-layout">
      <div className="panel-col panel-col-left">
        {left.map(renderPanel)}
      </div>
      <div className="panel-col panel-col-right">
        {right.map(renderPanel)}
      </div>
    </div>
  )
}

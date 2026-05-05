import type { PanelSize } from '../lib/grid-layout'

interface PanelProps {
  id: string
  title: string
  badge?: string
  size: PanelSize
  isDragging: boolean
  isDropTarget: boolean
  onHide: () => void
  onDragStart: (e: React.DragEvent) => void
  onDragOver: (e: React.DragEvent) => void
  onDragLeave: (e: React.DragEvent) => void
  onDrop: (e: React.DragEvent) => void
  children: React.ReactNode
}

export function Panel({
  title, badge, isDragging, isDropTarget,
  onHide, onDragStart, onDragOver, onDragLeave, onDrop,
  children,
}: PanelProps) {
  const classes = [
    'panel',
    isDragging  ? 'dragging'    : '',
    isDropTarget ? 'drop-target' : '',
  ].filter(Boolean).join(' ')

  return (
    <div
      className={classes}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div
        className="panel-header"
        draggable
        onDragStart={onDragStart}
      >
        <span className="panel-drag-handle">⠿</span>
        <span className="panel-title">{title}</span>
        {badge && <span className="panel-badge">{badge}</span>}
        <div className="panel-controls">
          <button className="panel-btn" onClick={onHide} title="Nascondi pannello">
            ✕
          </button>
        </div>
      </div>
      <div className="panel-body">
        {children}
      </div>
    </div>
  )
}

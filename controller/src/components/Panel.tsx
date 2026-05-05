import type { PanelSize } from '../lib/grid-layout'

interface PanelProps {
  id: string
  title: string
  size: PanelSize
  isDragging: boolean
  isDropTarget: boolean
  onResize: () => void
  onHide: () => void
  onDragStart: (e: React.DragEvent) => void
  onDragOver: (e: React.DragEvent) => void
  onDragLeave: (e: React.DragEvent) => void
  onDrop: (e: React.DragEvent) => void
  children: React.ReactNode
}

const SIZE_LABEL: Record<PanelSize, string> = { small: 'S', medium: 'M', large: 'L' }

export function Panel({
  title, size, isDragging, isDropTarget,
  onResize, onHide, onDragStart, onDragOver, onDragLeave, onDrop,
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
      data-size={size}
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
        <div className="panel-controls">
          <button className="panel-btn" onClick={onResize} title="Cambia dimensione">
            {SIZE_LABEL[size]}
          </button>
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

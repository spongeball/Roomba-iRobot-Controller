import { useCallback, useState } from 'react'

export type PanelSize = 'small' | 'medium' | 'large'

export interface PanelConfig {
  id: string
  size: PanelSize
  visible: boolean
  order: number
}

const STORAGE_KEY = 'roomba-layout-v3'

// 2-column grid: panels interleaved so CSS auto-placement fills left/right evenly
// left col:  mode(0), motor(2), sensor(4)
// right col: led(1),  joystick(3), log(5)
const DEFAULT_PANELS: PanelConfig[] = [
  { id: 'mode',     size: 'small', visible: true, order: 0 },
  { id: 'led',      size: 'small', visible: true, order: 1 },
  { id: 'motor',    size: 'small', visible: true, order: 2 },
  { id: 'joystick', size: 'small', visible: true, order: 3 },
  { id: 'sensor',   size: 'small', visible: true, order: 4 },
  { id: 'log',      size: 'small', visible: true, order: 5 },
]

const SIZE_CYCLE: PanelSize[] = ['small', 'medium', 'large']

function loadLayout(): PanelConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PANELS
    const saved = JSON.parse(raw) as PanelConfig[]
    // Merge: preserve defaults for panels not in saved
    const savedById = new Map(saved.map(p => [p.id, p]))
    return DEFAULT_PANELS.map(def => savedById.get(def.id) ?? def)
  } catch {
    return DEFAULT_PANELS
  }
}

function saveLayout(panels: PanelConfig[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(panels))
  } catch {
    // ignore storage errors
  }
}

interface UseGridLayoutResult {
  panels: PanelConfig[]
  reorder: (fromId: string, toId: string) => void
  resize: (id: string) => void
  toggle: (id: string) => void
  reset: () => void
}

export function useGridLayout(): UseGridLayoutResult {
  const [panels, setPanels] = useState<PanelConfig[]>(loadLayout)

  const update = useCallback((next: PanelConfig[]) => {
    saveLayout(next)
    setPanels(next)
  }, [])

  const reorder = useCallback((fromId: string, toId: string) => {
    if (fromId === toId) return
    setPanels(prev => {
      const next = [...prev]
      const fromIdx = next.findIndex(p => p.id === fromId)
      const toIdx   = next.findIndex(p => p.id === toId)
      if (fromIdx === -1 || toIdx === -1) return prev
      const fromOrder = next[fromIdx].order
      next[fromIdx] = { ...next[fromIdx], order: next[toIdx].order }
      next[toIdx]   = { ...next[toIdx],   order: fromOrder }
      saveLayout(next)
      return next
    })
  }, [])

  const resize = useCallback((id: string) => {
    setPanels(prev => {
      const next = prev.map(p => {
        if (p.id !== id) return p
        const idx = SIZE_CYCLE.indexOf(p.size)
        return { ...p, size: SIZE_CYCLE[(idx + 1) % SIZE_CYCLE.length] }
      })
      saveLayout(next)
      return next
    })
  }, [])

  const toggle = useCallback((id: string) => {
    setPanels(prev => {
      const next = prev.map(p => p.id === id ? { ...p, visible: !p.visible } : p)
      saveLayout(next)
      return next
    })
  }, [])

  const reset = useCallback(() => {
    update(DEFAULT_PANELS)
  }, [update])

  return { panels, reorder, resize, toggle, reset }
}

import { useState } from 'react'
import { SciMode, MODE_LABELS, MODE_COLORS } from '../lib/sci-mode'
import type { PanelConfig } from '../lib/grid-layout'
import { PANEL_TITLES } from './PanelGrid'

interface HeaderProps {
  isConnected: boolean
  currentMode: SciMode
  onOpenNotes: () => void
  onOpenLegend: () => void
  onOpenWifi: () => void
  hiddenPanels: PanelConfig[]
  onRestorePanel: (id: string) => void
  onResetLayout: () => void
}

export function Header({
  isConnected, currentMode,
  onOpenNotes, onOpenLegend, onOpenWifi,
  hiddenPanels, onRestorePanel, onResetLayout,
}: HeaderProps) {
  const [panelMenuOpen, setPanelMenuOpen] = useState(false)

  return (
    <header className="app-header">
      <h1>iRobot Roomba SCI</h1>

      <div className="header-right">
        {/* Badges first, then action buttons */}
        <span className={`connection-badge${isConnected ? ' connected' : ''}`}>
          {isConnected ? 'Connesso' : 'Non connesso'}
        </span>

        <span className={`mode-badge ${MODE_COLORS[currentMode]}`}>
          {MODE_LABELS[currentMode]}
        </span>

        <div className="header-actions">
          <button className="ghost" onClick={onOpenNotes}>? Note</button>
          <button className="ghost" onClick={onOpenLegend}>☰ Legenda</button>
          <button className="ghost" onClick={onOpenWifi} title="Configurazione WiFi">⚙ WiFi</button>

          <div className="dropdown">
            <button
              className="ghost"
              onClick={() => setPanelMenuOpen(o => !o)}
              title="Gestione pannelli"
            >
              ☰ Pannelli
            </button>
            {panelMenuOpen && (
              <>
                <div
                  style={{ position: 'fixed', inset: 0, zIndex: 49 }}
                  onClick={() => setPanelMenuOpen(false)}
                />
                <div className="dropdown-menu">
                  {hiddenPanels.length > 0 && (
                    <>
                      <div style={{ padding: '4px 10px', fontSize: '0.7em', color: '#555', borderBottom: '1px solid #333' }}>
                        Pannelli nascosti
                      </div>
                      {hiddenPanels.map(p => (
                        <button
                          key={p.id}
                          className="dropdown-item"
                          onClick={() => { onRestorePanel(p.id); setPanelMenuOpen(false) }}
                        >
                          + {PANEL_TITLES[p.id] ?? p.id}
                        </button>
                      ))}
                      <div style={{ borderTop: '1px solid #333' }} />
                    </>
                  )}
                  <button
                    className="dropdown-item"
                    onClick={() => { onResetLayout(); setPanelMenuOpen(false) }}
                  >
                    ↺ Reset layout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

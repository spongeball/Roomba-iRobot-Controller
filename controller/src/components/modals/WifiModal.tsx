import { useState, useEffect } from 'react'
import { Modal } from './Modal'

interface WifiModalProps {
  onClose: () => void
}

function getBaseUrl(): string {
  if (!import.meta.env.VITE_APP_ON_DEVICE) {
    return `http://${window.location.hostname || '192.168.1.22'}`
  }
  return `${window.location.protocol}//${window.location.hostname}`
}

type Status = 'loading' | 'idle' | 'saving' | 'saved' | 'error'

export function WifiModal({ onClose }: WifiModalProps) {
  const [status, setStatus] = useState<Status>('loading')
  const [errorMsg, setErrorMsg] = useState('')

  const [ssidRouter, setSsidRouter] = useState('')
  const [passwordRouter, setPasswordRouter] = useState('')
  const [ssidAP, setSsidAP] = useState('')
  const [passwordAP, setPasswordAP] = useState('')
  const [ipAddr, setIpAddr] = useState('')
  const [hostname, setHostname] = useState('')

  useEffect(() => {
    fetch(`${getBaseUrl()}/wificonfig`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() })
      .then(data => {
        setSsidRouter(data.ssid_Router ?? '')
        setSsidAP(data.ssid_AP ?? '')
        setIpAddr(data.ipAddr ?? '')
        setHostname(data.hostname ?? '')
        setStatus('idle')
      })
      .catch(e => {
        setErrorMsg(`Impossibile caricare la configurazione: ${e.message}`)
        setStatus('error')
      })
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('saving')
    setErrorMsg('')

    const body: Record<string, string> = {
      ssid_Router: ssidRouter,
      ssid_AP: ssidAP,
      ipAddr,
      hostname,
      password_Router: passwordRouter,
      password_AP: passwordAP,
    }

    try {
      const r = await fetch(`${getBaseUrl()}/wifisetup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!r.ok) {
        const text = await r.text()
        throw new Error(text || `HTTP ${r.status}`)
      }
      setPasswordRouter('')
      setPasswordAP('')
      setStatus('saved')
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Errore sconosciuto')
      setStatus('error')
    }
  }

  return (
    <Modal title="Configurazione WiFi" onClose={onClose}>
      {status === 'loading' && (
        <p style={{ color: 'var(--text-dim)', margin: '12px 0' }}>Caricamento...</p>
      )}

      {status !== 'loading' && (
        <form className="wifi-form" onSubmit={handleSubmit}>
          <div className="wifi-section">
            <div className="section-title">Rete Router (STA)</div>
            <div className="wifi-field">
              <label>SSID</label>
              <input
                type="text"
                value={ssidRouter}
                onChange={e => setSsidRouter(e.target.value)}
                placeholder="lascia vuoto per usare solo AP"
              />
            </div>
            <div className="wifi-field">
              <label>Password</label>
              <input
                type="password"
                value={passwordRouter}
                onChange={e => setPasswordRouter(e.target.value)}
                placeholder="lascia vuoto per non cambiare"
                autoComplete="new-password"
              />
            </div>
          </div>

          <div className="wifi-section">
            <div className="section-title">Access Point (fallback AP)</div>
            <div className="wifi-field">
              <label>SSID AP</label>
              <input
                type="text"
                value={ssidAP}
                onChange={e => setSsidAP(e.target.value)}
                placeholder="Nome access point"
                required
              />
            </div>
            <div className="wifi-field">
              <label>Password AP</label>
              <input
                type="password"
                value={passwordAP}
                onChange={e => setPasswordAP(e.target.value)}
                placeholder="lascia vuoto per non cambiare"
                autoComplete="new-password"
              />
            </div>
            <div className="wifi-field">
              <label>IP AP</label>
              <input
                type="text"
                value={ipAddr}
                onChange={e => setIpAddr(e.target.value)}
                placeholder="10.10.0.1"
                required
              />
            </div>
          </div>

          <div className="wifi-section">
            <div className="section-title">Dispositivo</div>
            <div className="wifi-field">
              <label>Hostname</label>
              <input
                type="text"
                value={hostname}
                onChange={e => setHostname(e.target.value)}
                placeholder="roomba"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="wifi-feedback wifi-feedback-error">{errorMsg}</div>
          )}
          {status === 'saved' && (
            <div className="wifi-feedback wifi-feedback-ok">
              Salvato. Riavviare il dispositivo per applicare le modifiche.
            </div>
          )}

          <div className="wifi-actions">
            <button type="button" className="ghost" onClick={onClose}>Chiudi</button>
            <button
              type="submit"
              className="primary"
              disabled={status === 'saving'}
            >
              {status === 'saving' ? 'Salvataggio...' : 'Salva'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}

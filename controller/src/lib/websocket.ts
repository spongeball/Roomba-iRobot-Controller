import { useCallback, useEffect, useRef, useState } from 'react'
import { decode_sensors, SENSOR_PKT_LEN, SensorData } from './sensor-decode'
import { SciMode, modeAfterCommand } from './sci-mode'

const RECONNECT_INTERVAL_MS = 1000

export type LogSource = 'fw' | 'ws' | 'err'

export interface LogEntry {
  id: number
  source: LogSource
  text: string
  ts: number
}

let _nextId = 0
function makeEntry(source: LogSource, raw: string): LogEntry {
  const text = source === 'fw' && raw.startsWith('[ESP32] ')
    ? raw.slice('[ESP32] '.length)
    : raw
  return { id: _nextId++, source, text, ts: Date.now() }
}

function getWebSocketUrl(): string {
  if (!import.meta.env.VITE_APP_ON_DEVICE) {
    return 'ws://192.168.1.22/ws'
  }
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
  return `${protocol}://${window.location.hostname}/ws`
}

interface UseWebSocketOptions {
  onSensorData: (data: SensorData) => void
  onModeChange: (mode: SciMode) => void
}

interface UseWebSocketResult {
  isConnected: boolean
  sendCommand: (commands: number[]) => void
  messages: LogEntry[]
  clearMessages: () => void
}

export function useWebSocket(
  { onSensorData, onModeChange }: UseWebSocketOptions
): UseWebSocketResult {
  const [isConnected, setIsConnected] = useState(false)
  const [messages, setMessages] = useState<LogEntry[]>([])
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectRef = useRef<number | null>(null)
  const sensorBufferRef = useRef<number[]>([])
  const currentModeRef = useRef<SciMode>('unknown')

  const addEntry = useCallback((source: LogSource, text: string) => {
    setMessages(prev => [...prev.slice(-299), makeEntry(source, text)])
  }, [])

  const clearMessages = useCallback(() => setMessages([]), [])

  const sendCommand = useCallback((commands: number[]) => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return
    wsRef.current.send(JSON.stringify({ commands }))

    const opcode = commands[0]
    if (opcode !== 137 && opcode !== 146) {
      addEntry('ws', `TX [${commands.join(', ')}]`)
    }

    const next = modeAfterCommand(opcode, currentModeRef.current)
    if (next !== currentModeRef.current) {
      currentModeRef.current = next
      onModeChange(next)
    }
  }, [onModeChange, addEntry])

  const connect = useCallback(() => {
    if (reconnectRef.current !== null) {
      window.clearTimeout(reconnectRef.current)
      reconnectRef.current = null
    }

    const ws = new WebSocket(getWebSocketUrl())

    ws.onopen = () => {
      sensorBufferRef.current = []
    }

    ws.onmessage = async (event) => {
      if (typeof event.data === 'string') {
        try {
          const msg = JSON.parse(event.data)
          if (msg.event === 'connected' && msg.sciMode) {
            setIsConnected(true)
            currentModeRef.current = msg.sciMode as SciMode
            onModeChange(msg.sciMode as SciMode)
            addEntry('ws', `Connesso — modalità: ${msg.sciMode}`)
          }
        } catch {
          addEntry('fw', event.data)
        }
        return
      }

      if (event.data instanceof Blob) {
        const buffer = await event.data.arrayBuffer()
        const bytes = Array.from(new Uint8Array(buffer))
        const buf = sensorBufferRef.current
        buf.push(...bytes)

        if (buf.length >= SENSOR_PKT_LEN) {
          try {
            const data = decode_sensors(new Uint8Array(buf.slice(0, SENSOR_PKT_LEN)))
            onSensorData(data)
          } catch (e) {
            addEntry('err', `Sensori: ${e}`)
          }
          sensorBufferRef.current = buf.slice(SENSOR_PKT_LEN)
        }
      }
    }

    ws.onclose = () => {
      setIsConnected(false)
      addEntry('ws', 'Disconnesso')
      reconnectRef.current = window.setTimeout(connect, RECONNECT_INTERVAL_MS)
    }

    ws.onerror = () => {
      setIsConnected(false)
      addEntry('err', 'Errore WebSocket')
    }

    wsRef.current = ws
  }, [onSensorData, onModeChange, addEntry])

  useEffect(() => {
    connect()
    return () => {
      if (reconnectRef.current !== null) window.clearTimeout(reconnectRef.current)
      wsRef.current?.close()
    }
  }, [connect])

  return { isConnected, sendCommand, messages, clearMessages }
}

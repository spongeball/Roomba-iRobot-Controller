export type SciMode = 'unknown' | 'off' | 'passive' | 'safe' | 'full'

// Comandi che cambiano modalità e la modalità risultante
// [opcode]: [modalità richiesta, modalità risultante]
const MODE_TRANSITIONS: Record<number, [SciMode[], SciMode]> = {
  128: [['off', 'passive', 'safe', 'full', 'unknown'], 'passive'], // Start
  130: [['passive'],                                   'safe'],    // Control
  131: [['full'],                                      'safe'],    // Safe
  132: [['safe'],                                      'full'],    // Full
  133: [['safe', 'full'],                              'passive'], // Power
  134: [['safe', 'full'],                              'passive'], // Spot
  135: [['safe', 'full'],                              'passive'], // Clean
  136: [['safe', 'full'],                              'passive'], // Max
}

// Comandi validi per modalità (non cambiano modalità)
const ALLOWED_IN: Record<number, SciMode[]> = {
  129: ['passive', 'safe', 'full'],           // Baud
  137: ['safe', 'full'],                      // Drive
  138: ['safe', 'full'],                      // Motors
  139: ['safe', 'full'],                      // Leds
  140: ['passive', 'safe', 'full'],           // Song
  141: ['safe', 'full'],                      // Play
  142: ['passive', 'safe', 'full'],           // Sensors
  143: ['passive', 'safe', 'full', 'unknown'], // Force-Seeking-Dock
  146: ['safe', 'full'],                      // Drive PWM
}

export function modeAfterCommand(cmd: number, current: SciMode): SciMode {
  const transition = MODE_TRANSITIONS[cmd]
  if (!transition) return current
  const [requiredModes, nextMode] = transition
  if (requiredModes.includes(current)) return nextMode
  return current
}

export function isCommandAllowed(cmd: number, current: SciMode): boolean {
  if (current === 'unknown') return true
  const transition = MODE_TRANSITIONS[cmd]
  if (transition) return transition[0].includes(current)
  const allowed = ALLOWED_IN[cmd]
  if (allowed) return allowed.includes(current)
  return true
}

// Modalità raggiungibili dalla modalità corrente con un singolo comando
export function reachableModes(current: SciMode): SciMode[] {
  const reachable = new Set<SciMode>()
  for (const [, [requiredModes, nextMode]] of Object.entries(MODE_TRANSITIONS)) {
    if (requiredModes.includes(current)) reachable.add(nextMode)
  }
  return Array.from(reachable)
}

// Comando da inviare per raggiungere la modalità target dalla corrente
export function commandToMode(from: SciMode, to: SciMode): number | null {
  for (const [opcodeStr, [requiredModes, nextMode]] of Object.entries(MODE_TRANSITIONS)) {
    if (nextMode === to && requiredModes.includes(from)) {
      return Number(opcodeStr)
    }
  }
  return null
}

export const MODE_LABELS: Record<SciMode, string> = {
  unknown: 'Sconosciuto',
  off:     'Off',
  passive: 'Passive',
  safe:    'Safe',
  full:    'Full',
}

export const MODE_DESCRIPTIONS: Record<SciMode, string> = {
  unknown: 'Stato non noto. Invia Start per inizializzare.',
  off:     'SCI spenta. Solo [128] Start accettato. Tasti fisici operativi.',
  passive: 'Sensori, canzoni, virtual buttons. Attuatori non controllabili. Tasti fisici operativi.',
  safe:    'Controllo completo. Protezioni cliff/wheeldrop/charger attive.',
  full:    'Controllo totale. Protezioni disabilitate. Tasti fisici ignorati.',
}

// Colore associato a ogni modalità (usato dalla UI)
export const MODE_COLORS: Record<SciMode, string> = {
  unknown: 'mode-unknown',
  off:     'mode-off',
  passive: 'mode-passive',
  safe:    'mode-safe',
  full:    'mode-full',
}

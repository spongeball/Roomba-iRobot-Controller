import { Modal } from './Modal'

interface LegendModalProps {
  onClose: () => void
}

export function LegendModal({ onClose }: LegendModalProps) {
  return (
    <Modal title="Legenda comandi SCI" onClose={onClose}>
      <h3>Comandi modalità</h3>
      <table>
        <thead>
          <tr><th>Codice</th><th>Comando</th><th>Da modalità</th><th>Risultato</th></tr>
        </thead>
        <tbody>
          <tr><td><span className="code">[128]</span></td><td>Start</td><td>qualsiasi</td><td>→ Passive</td></tr>
          <tr><td><span className="code">[130]</span></td><td>Control</td><td>Passive</td><td>→ Safe</td></tr>
          <tr><td><span className="code">[131]</span></td><td>Safe</td><td>Full</td><td>→ Safe</td></tr>
          <tr><td><span className="code">[132]</span></td><td>Full</td><td>Safe</td><td>→ Full</td></tr>
          <tr><td><span className="code">[133]</span></td><td>Power</td><td>Safe / Full</td><td>→ Passive</td></tr>
          <tr><td><span className="code">[134]</span></td><td>Spot</td><td>Safe / Full</td><td>→ Passive</td></tr>
          <tr><td><span className="code">[135]</span></td><td>Clean</td><td>Safe / Full</td><td>→ Passive</td></tr>
          <tr><td><span className="code">[136]</span></td><td>Max</td><td>Safe / Full</td><td>→ Passive</td></tr>
        </tbody>
      </table>

      <h3>Comandi attuatori</h3>
      <table>
        <thead>
          <tr><th>Codice</th><th>Comando</th><th>Modalità richiesta</th></tr>
        </thead>
        <tbody>
          <tr><td><span className="code">[137]</span></td><td>Drive (velocity + radius)</td><td>Safe / Full</td></tr>
          <tr><td><span className="code">[146]</span></td><td>Drive PWM (left + right)</td><td>Safe / Full</td></tr>
          <tr><td><span className="code">[138]</span></td><td>Motors (pulizia)</td><td>Safe / Full</td></tr>
          <tr><td><span className="code">[139]</span></td><td>LEDs</td><td>Safe / Full</td></tr>
          <tr><td><span className="code">[140]</span></td><td>Song (store)</td><td>Passive / Safe / Full</td></tr>
          <tr><td><span className="code">[141]</span></td><td>Play song</td><td>Safe / Full</td></tr>
        </tbody>
      </table>

      <h3>Comandi sensori</h3>
      <table>
        <thead>
          <tr><th>Codice</th><th>Comando</th><th>Modalità richiesta</th></tr>
        </thead>
        <tbody>
          <tr><td><span className="code">[142, 0]</span></td><td>Sensors packet 0 (26 byte)</td><td>Passive / Safe / Full</td></tr>
          <tr><td><span className="code">[143]</span></td><td>Force-Seeking-Dock</td><td>Passive / Safe / Full</td></tr>
        </tbody>
      </table>

      <h3>Pacchetto sensori (25 byte, push automatico)</h3>
      <table>
        <thead>
          <tr><th>Byte</th><th>Campo</th><th>Formato</th></tr>
        </thead>
        <tbody>
          <tr><td>0</td><td>Bump + Wheeldrop</td><td>bitmask</td></tr>
          <tr><td>1</td><td>Wall</td><td>0/1</td></tr>
          <tr><td>2–5</td><td>Cliff 0–3</td><td>0/1 × 4</td></tr>
          <tr><td>6</td><td>Virtual Wall</td><td>0/1</td></tr>
          <tr><td>7</td><td>Motor Overcurrent</td><td>bitmask</td></tr>
          <tr><td>8</td><td>Dirt Left</td><td>uint8</td></tr>
          <tr><td>9</td><td>Dirt Right</td><td>uint8</td></tr>
          <tr><td>10</td><td>Remote</td><td>uint8</td></tr>
          <tr><td>11</td><td>Buttons</td><td>bitmask</td></tr>
          <tr><td>12–13</td><td>Distance</td><td>int16 mm</td></tr>
          <tr><td>14–15</td><td>Angle</td><td>int16 mm diff</td></tr>
          <tr><td>16</td><td>Charging State</td><td>uint8</td></tr>
          <tr><td>17–18</td><td>Voltage</td><td>uint16 mV</td></tr>
          <tr><td>19–20</td><td>Current</td><td>int16 mA</td></tr>
          <tr><td>21</td><td>Temperature</td><td>int8 °C</td></tr>
          <tr><td>22–23</td><td>Charge Level</td><td>uint16 mAh</td></tr>
          <tr><td>24–25</td><td>Charge Capacity</td><td>uint16 mAh</td></tr>
        </tbody>
      </table>

      <h3>Bitmask bump/wheeldrop (byte 0)</h3>
      <table>
        <thead><tr><th>Bit</th><th>Significato</th></tr></thead>
        <tbody>
          <tr><td>0x01</td><td>Bump Right</td></tr>
          <tr><td>0x02</td><td>Bump Left</td></tr>
          <tr><td>0x04</td><td>Wheeldrop Right</td></tr>
          <tr><td>0x08</td><td>Wheeldrop Left</td></tr>
          <tr><td>0x10</td><td>Wheeldrop Caster</td></tr>
        </tbody>
      </table>
    </Modal>
  )
}

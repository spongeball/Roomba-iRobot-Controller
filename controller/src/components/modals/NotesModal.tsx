import { Modal } from './Modal'

interface NotesModalProps {
  onClose: () => void
}

export function NotesModal({ onClose }: NotesModalProps) {
  return (
    <Modal title="Note di funzionamento" onClose={onClose}>
      <h3>Le quattro modalità SCI</h3>
      <p>
        Il Roomba ha quattro modalità operative. L'app mostra sempre la modalità corrente
        e permette di passare solo alle modalità raggiungibili con un singolo comando.
      </p>
      <table>
        <thead>
          <tr>
            <th>Modalità</th>
            <th>Cosa è permesso</th>
            <th>Safety</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Off</strong></td>
            <td>Solo <code>[128]</code> Start</td>
            <td>—</td>
          </tr>
          <tr>
            <td><strong>Passive</strong></td>
            <td>Sensori, canzoni, virtual buttons. Tasti fisici operativi.</td>
            <td>attiva</td>
          </tr>
          <tr>
            <td><strong>Safe</strong></td>
            <td>Controllo motori e LED. Si ferma su cliff/wheeldrop.</td>
            <td><em>attiva</em></td>
          </tr>
          <tr>
            <td><strong>Full</strong></td>
            <td>Controllo totale. Tasti fisici ignorati.</td>
            <td><em>disabilitata</em></td>
          </tr>
        </tbody>
      </table>

      <h3>Transizioni</h3>
      <p>
        <code>[128]</code> Start → Passive (da qualsiasi modalità)<br />
        <code>[130]</code> Control → Safe (da Passive)<br />
        <code>[132]</code> Full → Full (da Safe)<br />
        <code>[131]</code> Safe → Safe (da Full)<br />
        <code>[133–136]</code> Power/Spot/Clean/Max → Passive (da Safe o Full)
      </p>

      <h3>Avvio ESP32</h3>
      <p>
        Al boot l'ESP32 invia <code>[128]</code> e porta il Roomba in <strong>Passive</strong>.
        I tasti fisici rimangono operativi. Alla connessione WebSocket l'app riceve la
        modalità corrente dall'ESP32.
      </p>
      <p>
        Per passare al controllo motori: usa il pannello Modalità per andare in Safe o Full.
      </p>

      <h3>Se il robot non risponde ai comandi</h3>
      <ol>
        <li>Invia <code>[128]</code> Start dal pannello Modalità → torna in Passive.</li>
        <li>Poi usa la card Safe o Full per riabilitare il controllo.</li>
        <li>Se i tasti fisici non rispondono, siamo in Safe/Full: invia <code>[133]</code> Power per tornare in Passive.</li>
      </ol>

      <h3>Sensori</h3>
      <p>
        L'ESP32 invia i dati sensori automaticamente (push). Il pannello Sensori si aggiorna
        in tempo reale. Il bottone <strong>Aggiorna</strong> invia manualmente <code>[142, 0]</code>
        per richiedere una lettura immediata. I sensori sono disponibili da Passive in poi.
      </p>

      <h3>Joystick</h3>
      <p>
        Il joystick usa il comando <code>[146]</code> Drive PWM con valori differenziali
        per le ruote sinistra e destra (−255 … +255). È attivo solo in Safe o Full.
        Lo slider velocità scala i valori massimi inviati.
      </p>
    </Modal>
  )
}

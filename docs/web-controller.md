# Web controller — interfaccia utente

## Layout desktop

Due colonne fisse che occupano tutto lo schermo. Ogni pannello ha `flex: 1` e si distribuisce equamente in altezza all'interno della propria colonna. Su mobile (<600px) il layout collassa in colonna singola con scroll naturale del browser.

I pannelli sono riordinabili via drag & drop sull'header. L'ordine è persistito in `localStorage`.

## Pannelli

### Modalità SCI (`mode`)

Mostra le 4 modalità (Off, Passive, Safe, Full) come card cliccabili. Le card raggiungibili dalla modalità corrente sono evidenziate. La card corrente pulsa.

Azioni sempre visibili (disabilitate se non in Safe/Full): Clean, Spot, Max, Dock.  
`Start [128]` è sempre abilitato.

La modalità Off non è raggiungibile via SCI — è solo un indicatore visivo.

### Motori Pulizia (`motor`)

Toggle button per Side Brush, Vacuum, Main Brush con direzione configurabile. Pulsante "Stop tutti" invia `[138, 0]`. Richiede Safe o Full.

### Movimento (`joystick`)

Joystick analogico touch/mouse che invia comandi Drive PWM (`[146, ...]`). Slider velocità massima 10–255. Richiede Safe o Full.

Il rate limiting drive è applicato a due livelli:
1. **Client**: eventi `mousemove`/`touchmove` generano comandi continui
2. **Firmware**: throttling a 50 ms (20 cmd/s max)

### LED (`led`)

4 toggle button per i LED fisici del Roomba:

| Bottone | LED fisico | Bit |
|---|---|---|
| Batteria | Power LED batteria | 0x01 |
| Spot | LED Spot | 0x02 |
| Dock | LED Dock | 0x04 |
| Warning | LED Warning | 0x08 |

Slider colore (verde↔rosso) e intensità. Pulsanti Honk e Sirena (canzoni pre-caricate). Richiede Safe o Full.

### Sensori (`sensor`)

Pulsante per richiedere il pacchetto sensori (`[142, 0]`). I dati vengono aggiornati ogni volta che il Roomba risponde. Griglia 2×2 con 4 gruppi:

- **Batteria**: percentuale, voltaggio, corrente, temperatura, stato carica
- **Contatto**: bump sx/dx, sollevata sx/dx (alert visivo se attivi)
- **Pavimento**: cliff 0–3, sensore muro (alert visivo se cliff attivo)
- **Sporco + Odometria**: dirt sx/dx, distanza percorsa, angolo

I valori modificati si animano brevemente al cambio.

### Log (`log`)

Registro messaggi in tempo reale con timestamp `HH:MM:SS`. Tre sorgenti:

| Badge | Sorgente | Colore |
|---|---|---|
| FW | Log firmware ESP32 | verde |
| WS | Eventi WebSocket client | azzurro |
| ERR | Errori | rosso |

I comandi SCI inviati appaiono come `TX [opcode, ...]`. I comandi drive (137/146) sono soppressi per non intasare il log durante il movimento.

Pulsante cestino (icona SVG) per svuotare il log.

## Badge "modalità richiesta"

I pannelli Motor, Joystick e LED mostrano un badge `Safe / Full` nell'header quando la modalità corrente non permette l'uso dei controlli. Il badge scompare quando si entra in Safe o Full.

## Header

- Badge connessione (grigio = disconnesso, verde pulsante = connesso)
- Badge modalità corrente (colore specifico per modalità)
- Menu dropdown: Note SCI, Legenda comandi, Configurazione WiFi, ripristino pannelli nascosti, reset layout

## Gestione connessione WebSocket

- URL in produzione: `ws://<hostname>/ws` (stesso host della pagina)
- URL in sviluppo: `ws://192.168.1.22/ws` (quando `VITE_APP_ON_DEVICE` non è settato)
- Riconnessione automatica ogni 1000 ms dopo disconnect
- `isConnected` diventa `true` alla ricezione dell'evento `{"event":"connected"}` dal firmware (non all'apertura del socket)

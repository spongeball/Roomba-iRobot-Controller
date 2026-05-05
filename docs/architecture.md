# Architettura del sistema

## Overview

Controller wireless per Roomba iRobot 600 series basato su ESP32. Il robot viene comandato via protocollo SCI (Serial Command Interface) su UART. L'interfaccia utente è una web app React servita direttamente dall'ESP32.

```
Browser
  │  HTTP GET /          → pagina controller
  │  WebSocket /ws       → comandi SCI + stream sensori
  ▼
ESP32
  │  UART2 115200 baud
  ▼
Roomba SCI
```

## Stack firmware

| Layer | Libreria |
|---|---|
| HTTP / WebSocket | ESPAsyncWebServer + AsyncTCP |
| JSON | ArduinoJson v6 |
| Filesystem | LittleFS |
| OTA | esp-idf `Update.h` + `esp_ota_ops.h` |
| Configurazione | EEPROM (struct serializzata) |

## Stack web app

| Layer | Tecnologia |
|---|---|
| Framework | React 18 + TypeScript |
| Build | Vite + vite-plugin-singlefile + vite-plugin-minify |
| Comunicazione | WebSocket nativo |

## Struttura file progetto

```
roomba/
├── src/                    # Firmware ESP32
│   ├── main.cpp            # Entry point, routes HTTP/WS, loop SCI
│   ├── Config.h/cpp        # Configurazione persistente su EEPROM
│   ├── WifiSetup.h         # Connessione STA/AP, mDNS, endpoint /wifisetup
│   ├── OTA.h               # Handler OTA firmware e web app
│   ├── secrets.h           # Credenziali (gitignored)
│   ├── secrets.h.sample    # Template credenziali
│   └── index.h             # Asset web app embeddato (auto-generato)
│
├── controller/             # Web app React
│   ├── src/
│   │   ├── lib/
│   │   │   ├── websocket.ts      # Hook WebSocket + log + sensor buffer
│   │   │   ├── sensor-decode.ts  # Parsing pacchetto sensori 26 byte
│   │   │   ├── sci-mode.ts       # State machine modalità SCI
│   │   │   ├── drive.ts          # Encoder comandi Drive PWM
│   │   │   └── grid-layout.ts    # Persistenza layout pannelli (localStorage)
│   │   ├── components/
│   │   │   ├── RoombaController.tsx   # Root component
│   │   │   ├── Header.tsx             # Barra superiore con badge e menu
│   │   │   ├── PanelGrid.tsx          # Griglia 2 colonne + drag & drop
│   │   │   ├── Panel.tsx              # Contenitore pannello con header/badge
│   │   │   ├── panels/
│   │   │   │   ├── ModePanel.tsx      # Controllo modalità SCI
│   │   │   │   ├── MotorPanel.tsx     # Spazzole e aspirazione
│   │   │   │   ├── JoystickPanel.tsx  # Controllo movimento
│   │   │   │   ├── LedPanel.tsx       # LED + canzoni
│   │   │   │   ├── SensorPanel.tsx    # Richiesta e display sensori
│   │   │   │   └── LogPanel.tsx       # Log messaggi firmware/WS
│   │   │   └── modals/
│   │   │       ├── WifiModal.tsx      # Configurazione WiFi
│   │   │       ├── NotesModal.tsx     # Note modalità SCI
│   │   │       └── LegendModal.tsx    # Riferimento comandi
│   │   └── styles/globals.css
│   └── toESP32/            # Output build (auto-generato)
│
├── data/                   # Contenuto LittleFS (auto-generato da compile script)
│   └── index.html.gz
│
├── docs/                   # Questa documentazione
├── partitions_ota.csv      # Schema partizioni flash ESP32
├── platformio.ini          # Configurazione PlatformIO
├── pre_build.py            # Script pre-build SCons
├── compile_page_bytes.sh   # Pipeline build web app → firmware header
└── ROADMAP.md              # Piano di sviluppo
```

## Flusso dati comandi

1. Utente interagisce con la web app (joystick, bottoni)
2. `sendCommand(commands: number[])` serializza in JSON: `{"commands": [opcode, ...]}`
3. WebSocket invia al firmware
4. `onWsEvent` deserializza, applica rate limiting per drive (137/146), scrive su UART2
5. Roomba esegue il comando SCI

## Flusso dati sensori

1. La web app invia `{"commands": [142, 0]}` — richiesta pacchetto sensori completo (26 byte)
2. Roomba risponde su UART2
3. Il `loop()` legge i byte disponibili, li invia come messaggio WebSocket binario
4. Il client accumula i byte in `sensorBufferRef` fino a 26 byte, poi chiama `decode_sensors()`
5. I dati decodificati aggiornano il `SensorDisplay`

## Modalità SCI

```
unknown ──[128]──→ passive ──[130]──→ safe ──[132]──→ full
                     ↑                  │               │
                     └──────────────────┘               │
                     ←──────[133/134/135/136]───────────┘
```

I comandi che cambiano modalità sono tracciati client-side in `sci-mode.ts`. La modalità corrente determina quali controlli sono abilitati nell'UI.

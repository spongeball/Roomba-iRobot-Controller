# Documentazione — Roomba ESP32 Controller

## Indice

| File | Contenuto |
|---|---|
| [architecture.md](architecture.md) | Architettura del sistema, stack, struttura file, flussi dati |
| [configuration.md](configuration.md) | secrets.h, comportamento WiFi, Config EEPROM, endpoint HTTP |
| [build-and-flash.md](build-and-flash.md) | Pipeline build, flashing USB, OTA da riga di comando |
| [sci-protocol.md](sci-protocol.md) | Comandi SCI, modalità, pacchetto sensori, protocollo WebSocket |
| [web-controller.md](web-controller.md) | Pannelli UI, layout, gestione connessione, comportamento |
| [ota.md](ota.md) | Schema partizioni, rollback, endpoint OTA firmware e webapp |

## Stato implementazione

Fare riferimento a [ROADMAP.md](../ROADMAP.md) per il piano di sviluppo completo.

### Completato

- **Fase 1** — Stabilità firmware e UI controller
  - Buffer statico per comandi WebSocket (eliminato `new`/`delete`)
  - Rate limiting comandi drive (50 ms, opcode 137/146)
  - LedPanel: checkbox → toggle button con label corretti
  - ModePanel: Clean/Spot/Max/Dock sempre visibili, rimosso bottone Power
  - Badge "Safe / Full" nell'header dei pannelli che lo richiedono
  - Sensor display: griglia 2×2 fissa (rimossa regola 1×4)
  - Panel: rimosso bottone resize, pannelli a altezza uguale su desktop
  - Log: icona SVG cestino, altezza espansa
  - Log comandi TX nel pannello Log (drive esclusi)
  - Fix baudrate SCI: 115200 (era 115220)

- **Fase 2** — OTA e sicurezza
  - Schema partizioni dual-bank OTA (`partitions_ota.csv`)
  - LittleFS per web app con fallback a asset embeddato
  - Endpoint `POST /ota/firmware` con rollback automatico
  - Endpoint `POST /ota/webapp` (aggiornamento senza riavvio)
  - Autenticazione Bearer token su endpoint OTA
  - Rate limiting OTA (10 s tra richieste)
  - AP in WPA2-PSK (password non vuota per default)
  - Script pre-build PlatformIO (`pre_build.py`) cross-platform
  - Fix `compile_page_bytes.sh`: `sed` cross-platform (macOS/Linux)

### In piano

- **Fase 3** — Odometria e navigazione
  - Lettura sensori a timer fisso (20 Hz)
  - Accumulatore dead reckoning (Distance + Angle)
  - Registrazione percorso su LittleFS
  - Riproduzione percorso open-loop
  - Pagina navigazione nella web app

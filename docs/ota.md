# Aggiornamenti OTA

## Schema partizioni

Il firmware usa un layout dual-bank che consente aggiornamenti senza USB e rollback automatico in caso di firmware difettoso.

```
Flash 4MB:
┌─────────────────────────────────────────────────────────────┐
│ nvs (20KB)  │ otadata (8KB)                                 │
├─────────────┴───────────────────────────────────────────────┤
│ ota_0  (1920 KB)  — partizione app attiva                   │
├─────────────────────────────────────────────────────────────┤
│ ota_1  (1920 KB)  — partizione app di standby               │
├─────────────────────────────────────────────────────────────┤
│ littlefs (192 KB) — web app + dati futuri                   │
└─────────────────────────────────────────────────────────────┘
```

## Rollback automatico

Meccanismo gestito dal bootloader ESP32:

1. Flash del nuovo firmware su partizione di standby
2. `otadata` aggiornata per puntare alla nuova partizione
3. Riavvio — il bootloader lancia il nuovo firmware
4. Il nuovo firmware chiama `esp_ota_mark_app_valid_cancel_rollback()` nella prima riga di `setup()`
5. Se questa chiamata non avviene entro il timeout del watchdog, il bootloader ripristina la partizione precedente al prossimo riavvio

La chiamata è nella prima riga di `setup()` — se il firmware si blocca prima di arrivarci (panic, hard fault, loop infinito in init), il rollback è automatico.

## Autenticazione OTA

Entrambi gli endpoint OTA richiedono un Bearer token nell'header HTTP:

```
Authorization: Bearer <token>
```

Il token è configurato in `src/secrets.h` come `DEVICE_AUTH_TOKEN`. Se vuoto, gli endpoint non richiedono autenticazione (sviluppo).

Rate limiting: massimo 1 richiesta ogni 10 secondi per entrambi gli endpoint.

## OTA firmware

### Endpoint

```
POST /ota/firmware
Content-Type: multipart/form-data
Authorization: Bearer <token>
```

Il campo `file` contiene il file `.bin` generato da PlatformIO.

### Comando curl

```bash
curl -X POST http://roomba.local/ota/firmware \
  -H "Authorization: Bearer mio_token" \
  -F "file=@.pio/build/esp32dev/firmware.bin"
```

### Comportamento

- Il firmware riceve il `.bin` in chunk (handler `handleFirmwareUpload`)
- `Update.begin()` → `Update.write()` per ogni chunk → `Update.end()`
- In caso di errore mid-flash: `Update.abort()`, risposta HTTP 500, partizione precedente intatta
- In caso di successo: risposta HTTP 200, riavvio dopo 500 ms

### Script completo (build + flash OTA)

```bash
#!/bin/bash
TOKEN="mio_token"
HOST="roomba.local"

# Build
pio run

# Flash OTA
curl -X POST "http://$HOST/ota/firmware" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@.pio/build/esp32dev/firmware.bin" \
  --progress-bar
```

## OTA web app

### Endpoint

```
POST /ota/webapp
Content-Type: multipart/form-data
Authorization: Bearer <token>
```

Il campo `file` contiene il file `index.html.gz`.

### Comando curl

```bash
# Prima compilare la web app
bash compile_page_bytes.sh

# Poi caricare
curl -X POST http://roomba.local/ota/webapp \
  -H "Authorization: Bearer mio_token" \
  -F "file=@data/index.html.gz"
```

### Comportamento

- Il file viene scritto su LittleFS come `/index.html.gz`
- La nuova versione è servita al prossimo `GET /` — nessun riavvio necessario
- Se LittleFS non è disponibile o il file non esiste, il firmware serve il fallback embeddato in flash (`index.h`)

### Priorità di servizio

```
GET / → LittleFS /index.html.gz esiste?
           Sì → serve da LittleFS
           No → serve asset embeddato in flash (index.h)
```

## LittleFS — prima inizializzazione

Dopo il primo flash del firmware con schema partizioni OTA, il filesystem LittleFS deve essere inizializzato tramite USB:

```bash
bash compile_page_bytes.sh   # genera data/index.html.gz
pio run --target uploadfs    # flasha il filesystem
```

Operazioni successive possono usare OTA webapp senza USB.

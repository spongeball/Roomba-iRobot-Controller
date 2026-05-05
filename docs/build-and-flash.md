# Build e flashing

## Prerequisiti

- [PlatformIO](https://platformio.org/) (CLI o estensione VS Code / CLion)
- Node.js >= 18
- `xxd`, `gzip`, `bash` (su Linux già presenti; su macOS installare con Homebrew se mancanti)

## Prima build

```bash
# 1. Creare secrets.h partendo dal template
cp src/secrets.h.sample src/secrets.h
# Editare src/secrets.h con le proprie credenziali

# 2. Build completa (web app + firmware) tramite PlatformIO
pio run

# Il pre-script pre_build.py esegue automaticamente compile_page_bytes.sh
# che compila la web app React, la comprime e la embedd in src/index.h
```

Il bottone **Build** nell'IDE PlatformIO esegue lo stesso flusso.

## Pipeline build web app

Lo script `compile_page_bytes.sh` esegue questi passi in sequenza:

```
npm run build (Vite + viteSingleFile + minify)
      ↓
toESP32/index.html  (HTML singolo file, JS e CSS inline)
      ↓
gzip -9
      ↓
toESP32/index.html.gz
      ↓
xxd -i → toESP32/index.h  (array C con prefisso const)
      ↓
src/index.h          ← incluso dal firmware come fallback embeddato
data/index.html.gz   ← usato per upload LittleFS (pio run -t uploadfs)
```

## Flashing firmware via USB

```bash
pio run --target upload
```

## Flashing filesystem LittleFS via USB

Necessario solo la prima volta, o dopo aver modificato i contenuti di `data/`:

```bash
# Prima lanciare compile_page_bytes.sh per aggiornare data/index.html.gz
bash compile_page_bytes.sh

# Poi flashare il filesystem
pio run --target uploadfs
```

> **Nota**: dopo il flash del firmware con schema partizioni OTA, il filesystem LittleFS deve essere flashato separatamente almeno una volta. Successivamente può essere aggiornato via OTA (`/ota/webapp`).

## Schema partizioni flash (4MB)

Definito in `partitions_ota.csv`:

| Partizione | Tipo | Offset | Dimensione |
|---|---|---|---|
| nvs | data/nvs | 0x9000 | 20 KB |
| otadata | data/ota | 0xE000 | 8 KB |
| ota_0 | app/ota_0 | 0x10000 | 1920 KB |
| ota_1 | app/ota_1 | 0x1F0000 | 1920 KB |
| littlefs | data/spiffs | 0x3D0000 | 192 KB |

Le due partizioni app (`ota_0`, `ota_1`) consentono il rollback automatico: se il nuovo firmware non chiama `esp_ota_mark_app_valid_cancel_rollback()` entro il timeout del bootloader, viene ripristinata la partizione precedente. La chiamata è nella prima riga di `setup()`.

## OTA senza USB

### Aggiornamento firmware

```bash
curl -X POST http://roomba.local/ota/firmware \
  -H "Authorization: Bearer <token>" \
  -F "file=@.pio/build/esp32dev/firmware.bin"
```

Il dispositivo si riavvia automaticamente dopo il flash. In caso di errore mid-flash, la partizione attiva rimane invariata.

### Aggiornamento web app

```bash
# Prima compilare la web app
bash compile_page_bytes.sh

# Poi caricare solo il file gzip
curl -X POST http://roomba.local/ota/webapp \
  -H "Authorization: Bearer <token>" \
  -F "file=@data/index.html.gz"
```

La nuova web app è attiva al prossimo reload della pagina, senza riavvio del firmware.

### Token OTA

Il token è definito in `src/secrets.h`:

```c
#define DEVICE_AUTH_TOKEN "mio_token_segreto"
```

Se `DEVICE_AUTH_TOKEN` è vuoto (`""`), gli endpoint OTA non richiedono autenticazione. Utile in fase di sviluppo, da evitare in produzione.

## Monitor seriale

```bash
pio device monitor --baud 115200
```

I log del firmware sono prefissati con `[ESP32]` e vengono inoltrati anche ai client WebSocket connessi (visibili nel pannello Log dell'app web).

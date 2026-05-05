# Configurazione

## secrets.h

Copiare `src/secrets.h.sample` in `src/secrets.h` e compilare i valori. Il file è gitignored.

```c
// Rete WiFi del router (STA mode)
// Lascia WIFI_SSID vuoto ("") per avviare direttamente in AP mode
#define WIFI_SSID     "NomeRete"
#define WIFI_PASSWORD "PasswordRete"

// Access Point creato dall'ESP32 come fallback (o modalità primaria)
// Minimo 8 caratteri per WPA2. Vuoto = rete aperta
#define AP_SSID     "Roomba"
#define AP_PASSWORD "roomba42"

// IP dell'Access Point
#define AP_IP "10.10.0.1"

// Hostname mDNS — raggiungibile come <hostname>.local
#define DEVICE_HOSTNAME "roomba"

// Token per gli endpoint OTA — vuoto = OTA senza autenticazione
#define DEVICE_AUTH_TOKEN ""
```

## Comportamento WiFi

All'avvio il firmware tenta la connessione alla rete STA per 15 secondi. Se il timeout scade (o `WIFI_SSID` è vuoto), attiva l'Access Point con le credenziali AP.

| Scenario | Risultato |
|---|---|
| `WIFI_SSID` vuoto | AP mode immediata |
| Connessione STA riuscita | STA mode, mDNS attivo (`roomba.local`) |
| Connessione STA fallita | AP mode fallback |

## Configurazione runtime

I parametri di rete sono modificabili a runtime tramite la modal WiFi nell'interfaccia web, che chiama `POST /wifisetup` con payload JSON:

```json
{
  "ssid_Router":    "NomeRete",
  "password_Router":"PasswordRete",
  "ssid_AP":        "Roomba",
  "password_AP":    "roomba42",
  "ipAddr":         "10.10.0.1",
  "hostname":       "roomba"
}
```

Le modifiche sono salvate su EEPROM e applicate al prossimo riavvio.

## Struttura Config (EEPROM)

La struct `Config` è serializzata direttamente su EEPROM (offset 0, dimensione ~665 byte). Un byte preamble `0xFD` all'offset 0 indica configurazione valida; se assente, vengono caricati i default da `secrets.h`.

| Campo | Tipo | Default |
|---|---|---|
| `ssid_Router` | `StaticString<100>` | `WIFI_SSID` |
| `password_Router` | `StaticString<100>` | `WIFI_PASSWORD` |
| `ssid_AP` | `StaticString<100>` | `AP_SSID` |
| `password_AP` | `StaticString<100>` | `AP_PASSWORD` |
| `IP_AP` | `StaticString<100>` | `AP_IP` |
| `hostname` | `StaticString<100>` | `DEVICE_HOSTNAME` |
| `auth_token` | `StaticString<64>` | `DEVICE_AUTH_TOKEN` |

## Endpoint HTTP

| Metodo | Path | Descrizione | Auth |
|---|---|---|---|
| GET | `/` | Pagina controller web | No |
| GET | `/wificonfig` | Configurazione WiFi corrente (JSON) | No |
| POST | `/wifisetup` | Aggiorna configurazione WiFi | No |
| GET | `/off` | Spegne LED onboard (debug) | No |
| POST | `/ota/firmware` | Upload nuovo firmware `.bin` | Bearer token |
| POST | `/ota/webapp` | Upload nuova web app `.html.gz` | Bearer token |
| WS | `/ws` | Canale comandi SCI e stream sensori | No |

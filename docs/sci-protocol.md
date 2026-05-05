# Protocollo SCI — Roomba 600 series

## Connessione fisica

- **Interfaccia**: connettore Mini-DIN 7 pin sul Roomba
- **UART ESP32**: `Serial2` (GPIO 16 RX, GPIO 17 TX)
- **Baudrate**: 115200 baud, 8N1
- **Livelli logici**: 5V — necessario level shifter o resistore di pull-down se ESP32 è 3.3V

## Modalità operative

| Modalità | Opcode | Descrizione |
|---|---|---|
| Passive | 128 (Start) | Sensori attivi, tasti fisici operativi, attuatori non controllabili |
| Safe | 130 (Control) | Controllo completo, protezioni cliff/wheeldrop/charger attive |
| Full | 132 (Full) | Controllo totale, protezioni disabilitate, tasti fisici ignorati |

### Transizioni tra modalità

```
qualsiasi ──[128]──→ passive
passive   ──[130]──→ safe
safe      ──[132]──→ full
full      ──[131]──→ safe
safe/full ──[133]──→ passive   (Power)
safe/full ──[134]──→ passive   (Spot clean)
safe/full ──[135]──→ passive   (Clean)
safe/full ──[136]──→ passive   (Max clean)
```

## Comandi principali implementati

### Drive PWM [146] — usato dal joystick

```
[146] [right_high] [right_low] [left_high] [left_low]
```

Valori: -255 (indietro) … 0 (fermo) … 255 (avanti) per ciascuna ruota.  
Encodato in `controller/src/lib/drive.ts`.

### Drive velocità/raggio [137]

```
[137] [vel_high] [vel_low] [rad_high] [rad_low]
```

Velocità: -500 … 500 mm/s. Raggio: -2000 … 2000 mm (32768 = dritto, 1 = spin sx, -1 = spin dx).

### Motori pulizia [138]

```
[138] [bitmask]
```

| Bit | Significato |
|---|---|
| 0x01 | Side brush ON |
| 0x02 | Vacuum ON |
| 0x04 | Main brush ON |
| 0x08 | Side brush CCW |
| 0x10 | Main brush outward |

### LED [139]

```
[139] [led_bits] [power_color] [power_intensity]
```

| Bit `led_bits` | LED fisico |
|---|---|
| 0x01 | Batteria |
| 0x02 | Spot |
| 0x04 | Dock |
| 0x08 | Warning |

`power_color`: 0 = verde, 255 = rosso. `power_intensity`: 0–255.

### Sensori [142]

```
[142] [packet_id]
```

`packet_id = 0` richiede il pacchetto completo (26 byte). Il Roomba risponde su UART.

### Canzoni [140] store / [141] play

```
[140] [song_num] [song_length] [note1] [duration1] ...
[141] [song_num]
```

Note: valori MIDI (60 = Do4). Duration: unità di 1/64 secondi.

## Pacchetto sensori (26 byte)

Risposta al comando `[142, 0]`:

| Byte | Campo | Tipo | Note |
|---|---|---|---|
| 0 | Bump + Wheeldrop | bitmask | 0x01=BumpR, 0x02=BumpL, 0x04=WheelR, 0x08=WheelL, 0x10=Caster |
| 1 | Wall | bool | |
| 2–5 | Cliff 0–3 | bool×4 | |
| 6 | Virtual Wall | bool | |
| 7 | Motor Overcurrent | bitmask | |
| 8 | Dirt Left | uint8 | 0–255 |
| 9 | Dirt Right | uint8 | 0–255 |
| 10 | Remote Control | uint8 | codice IR |
| 11 | Buttons | bitmask | 0x01=Max, 0x02=Clean, 0x04=Spot, 0x08=Power |
| 12–13 | Distance | int16 | mm percorsi dall'ultima lettura |
| 14–15 | Angle | int16 | mm diff. ruote dall'ultima lettura |
| 16 | Charging State | uint8 | 0=No, 1=Ricondizia., 2=Full, 3=Trickle, 4=Attesa, 5=Errore |
| 17–18 | Voltage | uint16 | mV |
| 19–20 | Current | int16 | mA (negativo = scarica) |
| 21 | Temperature | int8 | °C |
| 22–23 | Charge | uint16 | mAh |
| 24–25 | Capacity | uint16 | mAh |

> **Importante**: Distance e Angle sono **incrementali** — si azzerano dopo ogni lettura. Per odometria affidabile devono essere campionati a intervallo fisso senza saltare cicli.

## Protocollo WebSocket

### Client → Firmware

```json
{"commands": [opcode, byte1, byte2, ...]}
```

Vincoli firmware:
- Dimensione array: 1–32 byte
- Opcode 137 e 146 (drive): throttled a 50 ms (20 cmd/s max)
- Payload oltre 32 byte: scartato con log di errore

### Firmware → Client

- **Testo JSON**: eventi di sistema (`{"event":"connected","sciMode":"passive"}`) e log (`[ESP32] messaggio`)
- **Binario**: byte grezzi del pacchetto sensori (26 byte), forwarded direttamente da UART2

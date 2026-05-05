#include <Arduino.h>
#include <AsyncTCP.h>
#include <ESPAsyncWebSrv.h>
#include <WiFi.h>
#include "ArduinoJson-v6.21.5.h"

#include "WifiSetup.h"
#include "index.h"

#define LED 2
#define ActiveSerial Serial2

AsyncWebServer server(80);
AsyncWebSocket ws("/ws");

// Serial-only log — safe inside WebSocket callbacks (no wsLogFn, no reentranza)
#define WS_LOG(fmt, ...) Serial.printf("[ESP32] " fmt "\n", ##__VA_ARGS__)

void onWsEvent(AsyncWebSocket* server, AsyncWebSocketClient* client,
  AwsEventType type, void* arg, uint8_t* data, size_t len)
{
  if (type == WS_EVT_CONNECT)
  {
    WS_LOG("WS client #%u connected from %s", client->id(), client->remoteIP().toString().c_str());
    client->text("{\"event\":\"connected\",\"sciMode\":\"passive\"}");
  }
  else if (type == WS_EVT_DISCONNECT)
  {
    WS_LOG("WS client #%u disconnected", client->id());
  }
  else if (type == WS_EVT_DATA)
  {
    data[len] = 0;
    String dataStr = (const char*)data;

    StaticJsonDocument<200> doc;
    DeserializationError error = deserializeJson(doc, dataStr);

    if (error) {
      WS_LOG("deserializeJson() failed: %s", error.c_str());
      return;
    }

    JsonArray commands = doc["commands"];
    if (!commands.isNull()) {
      uint8_t* cmdArray = new uint8_t[commands.size()];
      for (size_t i = 0; i < commands.size(); i++) {
        cmdArray[i] = commands[i].as<uint8_t>();
      }
      ActiveSerial.write(cmdArray, commands.size());
      WS_LOG("Sent %d SCI bytes", (int)commands.size());
      delete[] cmdArray;
    }
  }
}

void setup()
{
  Serial.begin(115200); // Initialize debug serial
  LOG("Starting ESP32 application...");

  EEPROM.begin(700);

  // Initialize configuration if needed
  if (!cfg.load())
  {
    LOG("Initializing configuration with default values");
    cfg.save();
  }

  pinMode(LED, OUTPUT);
  WiFi_Setup();
  ActiveSerial.begin(115200);
  LOG("Serial communication initialized");

  // Setup WebSocket
  ws.onEvent(onWsEvent);
  server.addHandler(&ws);
  // Forward subsequent LOG calls to connected WebSocket clients
  wsLogFn = [](const char* msg) { ws.textAll(msg); };
  LOG("WebSocket handler initialized");
  // Get the roomba Ready
  // Pulse Low to the BRC pin to wake it up (if sleeping). BRC is pin 23
  // digitalWrite(23, LOW);
  // LOG("Pulsing BRC pin to wake up roomba");
  // delay(100);
  // digitalWrite(23, HIGH);
  // delay(100);
  // Reset the roomba
  // LOG("Resetting roomba [7]");
  // ActiveSerial.write(7);
  delay(500);
  // Start SCI → Passive mode (tasti fisici restano operativi)
  LOG("Running start command [128] -> Passive mode");
  ActiveSerial.write(128);
  delay(200);
  // Store songs while in Passive mode ([140] è accettato da Passive)
  LOG("Storing songs in the roomba");
  // Song 1: HONK HONK
  ActiveSerial.write(140);
  ActiveSerial.write(1);
  ActiveSerial.write(2);
  ActiveSerial.write(60);
  ActiveSerial.write(16);
  ActiveSerial.write(60);
  ActiveSerial.write(16);
  // Song 2: Police siren
  ActiveSerial.write(140);
  ActiveSerial.write(2);
  ActiveSerial.write(6);
  ActiveSerial.write(60);
  ActiveSerial.write(100);
  ActiveSerial.write(80);
  ActiveSerial.write(100);
  ActiveSerial.write(60);
  ActiveSerial.write(100);
  ActiveSerial.write(80);
  ActiveSerial.write(100);
  ActiveSerial.write(60);
  ActiveSerial.write(100);
  delay(200);



  // Serve the main page
  server.on("/", HTTP_GET, [](AsyncWebServerRequest* request) {
    AsyncWebServerResponse* response = request->beginResponse_P(
      200, "text/html", toESP32_index_html_gz, sizeof(toESP32_index_html_gz));
    response->addHeader("Access-Control-Allow-Origin", "*");
    response->addHeader("Content-Encoding", "gzip");
    request->send(response);
    });

  // Receive an HTTP GET request
  server.on("/off", HTTP_GET, [](AsyncWebServerRequest* request)
    {
      digitalWrite(LED, LOW);
      request->send(200, "text/plain", "ok");
    });
  // Add WiFi setup endpoint
  server.on("/wifisetup", HTTP_POST, [](AsyncWebServerRequest* request) {}, NULL, wifiSetupCallback);

  server.on("/wificonfig", HTTP_GET, wifiGetConfigCallback);

  // Start server
  server.begin();
  LOG_F("Web server started. IP address: %s", WiFi.localIP().toString().c_str());
  digitalWrite(LED, HIGH);
}

void loop()
{
  // Handle WebSocket events
  ws.cleanupClients();

  // Handle serial data (binary-safe: non usare readStringUntil che tronca su 0x0A)
  if (ActiveSerial.available())
  {
    uint8_t buf[64];
    size_t n = ActiveSerial.readBytes(buf, min((size_t)ActiveSerial.available(), sizeof(buf)));
    LOG_F("Received %d bytes from serial", (int)n);
    if (n > 0)
    {
      char hexLine[3 * sizeof(buf) + 1];
      size_t pos = 0;
      for (size_t i = 0; i < n && pos + 3 < sizeof(hexLine); i++)
      {
        int wrote = snprintf(hexLine + pos, sizeof(hexLine) - pos, "%02X ", buf[i]);
        if (wrote <= 0)
        {
          break;
        }
        pos += (size_t)wrote;
      }
      if (pos > 0)
      {
        hexLine[pos - 1] = '\0';
      }
      else
      {
        hexLine[0] = '\0';
      }
      LOG_F("SCI RX bytes: %s", hexLine);
    }
    ws.binaryAll(buf, n);
  }
}

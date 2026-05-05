#include <Arduino.h>
#include <AsyncTCP.h>
#include <ESPAsyncWebSrv.h>
#include <LittleFS.h>
#include <WiFi.h>
#include "esp_ota_ops.h"
#include "ArduinoJson-v6.21.5.h"

#include "WifiSetup.h"
#include "OTA.h"
#include "index.h"

#define LED 2
#define ActiveSerial Serial2

#define MAX_CMD_SIZE              32
#define DRIVE_CMD_MIN_INTERVAL_MS 50

static uint32_t lastDriveMs = 0;

// ─────────────────────────────────────────────────────────────────────────────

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

    // ── SCI commands ──────────────────────────────────────────────────────────
    JsonArray commands = doc["commands"];
    if (!commands.isNull()) {
      size_t n = commands.size();
      if (n == 0 || n > MAX_CMD_SIZE) {
        WS_LOG("CMD invalid size (%d), discarded", (int)n);
        return;
      }
      uint8_t opcode = commands[0].as<uint8_t>();
      if (opcode == 137 || opcode == 146) {
        uint32_t now = millis();
        if (now - lastDriveMs < DRIVE_CMD_MIN_INTERVAL_MS) return;
        lastDriveMs = now;
      }
      uint8_t cmdBuf[MAX_CMD_SIZE];
      for (size_t i = 0; i < n; i++) {
        cmdBuf[i] = commands[i].as<uint8_t>();
      }
      ActiveSerial.write(cmdBuf, n);
      WS_LOG("Sent %d SCI bytes", (int)n);
    }
  }
}

void setup()
{
  Serial.begin(115200);
  LOG("Starting ESP32 application...");

  // Mark this firmware boot as valid (OTA rollback cancellation)
  esp_ota_mark_app_valid_cancel_rollback();

  EEPROM.begin(700);

  if (!cfg.load())
  {
    LOG("Initializing configuration with default values");
    cfg.save();
  }

  // Mount LittleFS — used to serve the web app and store OTA webapp updates
  if (!LittleFS.begin(false)) {
    LOG("LittleFS mount failed — using embedded fallback asset");
  } else {
    LOG("LittleFS mounted");
  }

  pinMode(LED, OUTPUT);
  WiFi_Setup();
  ActiveSerial.begin(115200);
  LOG("Serial communication initialized");

  ws.onEvent(onWsEvent);
  server.addHandler(&ws);
  wsLogFn = [](const char* msg) { ws.textAll(msg); };
  LOG("WebSocket handler initialized");

  delay(500);
  LOG("Running start command [128] -> Passive mode");
  ActiveSerial.write(128);
  delay(200);
  LOG("Storing songs in the roomba");
  // Song 1: HONK HONK
  ActiveSerial.write(140); ActiveSerial.write(1); ActiveSerial.write(2);
  ActiveSerial.write(60);  ActiveSerial.write(16);
  ActiveSerial.write(60);  ActiveSerial.write(16);
  // Song 2: Police siren
  ActiveSerial.write(140); ActiveSerial.write(2); ActiveSerial.write(6);
  ActiveSerial.write(60);  ActiveSerial.write(100);
  ActiveSerial.write(80);  ActiveSerial.write(100);
  ActiveSerial.write(60);  ActiveSerial.write(100);
  ActiveSerial.write(80);  ActiveSerial.write(100);
  ActiveSerial.write(60);  ActiveSerial.write(100);
  delay(200);

  // ── HTTP routes ───────────────────────────────────────────────────────────

  // Main page — served from LittleFS if available, fallback to embedded asset.
  // Protected by HTTP Basic Auth when auth_token is configured.
  server.on("/", HTTP_GET, [](AsyncWebServerRequest* request) {
    if (LittleFS.exists("/index.html.gz")) {
      AsyncWebServerResponse* res = request->beginResponse(
        LittleFS, "/index.html.gz", "text/html");
      res->addHeader("Content-Encoding", "gzip");
      res->addHeader("Access-Control-Allow-Origin", "*");
      request->send(res);
    } else {
      AsyncWebServerResponse* res = request->beginResponse_P(
        200, "text/html", toESP32_index_html_gz, sizeof(toESP32_index_html_gz));
      res->addHeader("Content-Encoding", "gzip");
      res->addHeader("Access-Control-Allow-Origin", "*");
      request->send(res);
    }
  });

  server.on("/off", HTTP_GET, [](AsyncWebServerRequest* request) {
    digitalWrite(LED, LOW);
    request->send(200, "text/plain", "ok");
  });

  server.on("/wifisetup", HTTP_POST,
    [](AsyncWebServerRequest* request) {}, NULL, wifiSetupCallback);

  server.on("/wificonfig", HTTP_GET, wifiGetConfigCallback);

  // OTA firmware update — POST binary .bin via multipart
  server.on("/ota/firmware", HTTP_POST, handleFirmwareRequest, handleFirmwareUpload);

  // OTA web app update — POST .html.gz via multipart
  server.on("/ota/webapp", HTTP_POST, handleWebappRequest, handleWebappUpload);

  server.begin();
  LOG_F("Web server started. IP address: %s", WiFi.localIP().toString().c_str());
  digitalWrite(LED, HIGH);
}

void loop()
{
  ws.cleanupClients();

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
        if (wrote <= 0) break;
        pos += (size_t)wrote;
      }
      if (pos > 0) hexLine[pos - 1] = '\0';
      else         hexLine[0] = '\0';
      LOG_F("SCI RX bytes: %s", hexLine);
    }
    ws.binaryAll(buf, n);
  }
}

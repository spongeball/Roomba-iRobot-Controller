#pragma once

#include <Update.h>
#include <LittleFS.h>
#include <ESPAsyncWebSrv.h>
#include "Config.h"

#define OTA_RATE_LIMIT_MS 10000

static uint32_t lastOtaMs    = 0;
static bool     otaAuthFailed = false;

// Returns true if the Bearer token in the request matches cfg.auth_token.
// Always returns true when auth_token is empty (auth disabled).
static bool otaCheckAuth(AsyncWebServerRequest* request)
{
  if (strlen(cfg.auth_token.data) == 0) return true;
  if (!request->hasHeader("Authorization")) return false;
  String expected = String("Bearer ") + cfg.auth_token.data;
  return request->header("Authorization") == expected;
}

// ── Firmware OTA ─────────────────────────────────────────────────────────────

void handleFirmwareUpload(AsyncWebServerRequest* request, String filename,
  size_t index, uint8_t* data, size_t len, bool final)
{
  if (index == 0) {
    otaAuthFailed = false;

    if (!otaCheckAuth(request)) {
      LOG("OTA firmware: unauthorized");
      otaAuthFailed = true;
      return;
    }
    uint32_t now = millis();
    if (now - lastOtaMs < OTA_RATE_LIMIT_MS) {
      LOG("OTA firmware: rate limited");
      otaAuthFailed = true;
      return;
    }
    lastOtaMs = now;

    if (!Update.begin(UPDATE_SIZE_UNKNOWN)) {
      LOG_F("OTA firmware begin failed: %s", Update.errorString());
      otaAuthFailed = true;
      return;
    }
    LOG_F("OTA firmware start: %s", filename.c_str());
  }

  if (otaAuthFailed) return;

  if (Update.write(data, len) != len) {
    LOG_F("OTA firmware write error at %u", (unsigned)index);
  }

  if (final) {
    if (Update.end(true)) {
      LOG_F("OTA firmware complete: %u bytes", (unsigned)(index + len));
    } else {
      LOG_F("OTA firmware end failed: %s", Update.errorString());
    }
  }
}

void handleFirmwareRequest(AsyncWebServerRequest* request)
{
  if (otaAuthFailed) {
    request->send(401, "text/plain", "Unauthorized");
    return;
  }
  if (Update.hasError()) {
    request->send(500, "text/plain", Update.errorString());
    return;
  }
  AsyncWebServerResponse* res = request->beginResponse(200, "text/plain", "OK");
  res->addHeader("Connection", "close");
  request->send(res);
  delay(500);
  ESP.restart();
}

// ── Web app OTA ───────────────────────────────────────────────────────────────

static File    webappUploadFile;
static bool    webappAuthFailed = false;

void handleWebappUpload(AsyncWebServerRequest* request, String filename,
  size_t index, uint8_t* data, size_t len, bool final)
{
  if (index == 0) {
    webappAuthFailed = false;

    if (!otaCheckAuth(request)) {
      LOG("OTA webapp: unauthorized");
      webappAuthFailed = true;
      return;
    }
    uint32_t now = millis();
    if (now - lastOtaMs < OTA_RATE_LIMIT_MS) {
      LOG("OTA webapp: rate limited");
      webappAuthFailed = true;
      return;
    }
    lastOtaMs = now;

    webappUploadFile = LittleFS.open("/index.html.gz", "w");
    if (!webappUploadFile) {
      LOG("OTA webapp: cannot open file for write");
      webappAuthFailed = true;
      return;
    }
    LOG("OTA webapp start");
  }

  if (webappAuthFailed) return;

  if (webappUploadFile) webappUploadFile.write(data, len);

  if (final) {
    if (webappUploadFile) webappUploadFile.close();
    LOG_F("OTA webapp complete: %u bytes", (unsigned)(index + len));
  }
}

void handleWebappRequest(AsyncWebServerRequest* request)
{
  if (webappAuthFailed) {
    request->send(401, "text/plain", "Unauthorized");
    return;
  }
  request->send(200, "text/plain", "OK");
}

/*
 * ============================================================
 *  JPureva IoT Hardware Layer — ESP32 Firmware
 * ============================================================
 *  
 *  Sensors:
 *    1. DS18B20  — Freezer Temperature (GPIO 4)
 *    2. DHT22   — Kitchen Humidity + Ambient Temp (GPIO 5)
 *    3. TDS     — Water Quality / RO Check (GPIO 34, analog)
 *    4. IR Prox — Soap Dispenser Counter (GPIO 35, interrupt)
 *    5. Reed SW — Freezer Door Open/Close (GPIO 32)
 *
 *  Transmission:
 *    HTTP POST → /api/iot/ingress every 15 seconds (configurable)
 *
 *  Libraries required (install via Arduino Library Manager):
 *    - OneWire           (Paul Stoffregen)
 *    - DallasTemperature (Miles Burton)
 *    - DHT sensor library (Adafruit)
 *    - ArduinoJson       (Benoit Blanchon)
 *
 *  Board: ESP32 Dev Module
 *  Baud:  115200
 * ============================================================
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <DHT.h>
#include <ArduinoJson.h>

// ─── WiFi Configuration ─────────────────────────────────────
// Replace with your kitchen's WiFi network credentials
const char* ssid     = "YOUR_KITCHEN_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// ─── JPureva Cloud API URL ──────────────────────────────────
// For local dev: http://<YOUR_PC_IP>:8000/api/iot/ingress
// For production: https://api.jpureva.com/api/iot/ingress
const char* serverUrl = "http://192.168.1.XX:8000/api/iot/ingress";

// ─── Telemetry Interval ─────────────────────────────────────
const unsigned long TELEMETRY_INTERVAL_MS = 15000; // 15 seconds

// ─── Pin Definitions ────────────────────────────────────────
#define DS18B20_PIN       4    // OneWire data pin for freezer probe
#define DHT_PIN           5    // DHT22 data pin
#define DHT_TYPE          DHT22
#define TDS_PIN           34   // Analog input for TDS sensor
#define IR_SENSOR_PIN     35   // Digital input for IR proximity (soap)
#define REED_SWITCH_PIN   32   // Digital input for magnetic reed switch

// ─── Sensor Objects ─────────────────────────────────────────
OneWire oneWire(DS18B20_PIN);
DallasTemperature ds18b20(&oneWire);
DHT dht(DHT_PIN, DHT_TYPE);

// ─── Soap Counter (Interrupt-driven) ────────────────────────
volatile int soapUseCount = 0;
unsigned long lastSoapTrigger = 0;
const unsigned long SOAP_DEBOUNCE_MS = 2000; // 2-second debounce

// ISR for IR proximity sensor (FALLING edge = hand detected)
void IRAM_ATTR onSoapDispense() {
  unsigned long now = millis();
  if (now - lastSoapTrigger > SOAP_DEBOUNCE_MS) {
    soapUseCount++;
    lastSoapTrigger = now;
  }
}

// ─── Door Monitor ───────────────────────────────────────────
unsigned long doorOpenStartMs = 0;
unsigned long cumulativeDoorOpenMs = 0;
bool doorWasOpen = false;

// ─── POS Orders (placeholder — integrate with actual POS API) ─
int posOrders = 100;

// ─── Timing ─────────────────────────────────────────────────
unsigned long lastTelemetryMs = 0;

// ─── TDS Calibration ────────────────────────────────────────
// Voltage-to-TDS conversion factor (calibrate with known solution)
const float TDS_FACTOR = 0.5;       // Adjust per your sensor module
const float TDS_VREF = 3.3;         // ESP32 ADC reference voltage
const int   TDS_ADC_RESOLUTION = 4095; // 12-bit ADC

// ============================================================
//  SETUP
// ============================================================
void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println("============================================");
  Serial.println(" JPureva IoT Hardware Layer — Initializing");
  Serial.println("============================================");

  // ── Initialize Sensors ──────────────────────────────────
  ds18b20.begin();
  dht.begin();
  pinMode(TDS_PIN, INPUT);
  pinMode(IR_SENSOR_PIN, INPUT);
  pinMode(REED_SWITCH_PIN, INPUT_PULLUP);

  // ── Attach Soap Dispenser Interrupt ─────────────────────
  attachInterrupt(digitalPinToInterrupt(IR_SENSOR_PIN), onSoapDispense, FALLING);

  Serial.println("[OK] Sensors initialized.");

  // ── Connect to WiFi ─────────────────────────────────────
  Serial.print("Connecting to SSID: ");
  Serial.println(ssid);

  WiFi.begin(ssid, password);

  int retries = 0;
  while (WiFi.status() != WL_CONNECTED && retries < 40) {
    delay(500);
    Serial.print(".");
    retries++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println();
    Serial.println("[OK] WiFi Connected successfully!");
    Serial.print("IP Address: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println();
    Serial.println("[ERROR] WiFi connection FAILED. Will retry in telemetry loop.");
  }

  Serial.println("============================================");
  Serial.println(" JPureva IoT — Ready. Telemetry every 15s.");
  Serial.println("============================================");
}

// ============================================================
//  LOOP
// ============================================================
void loop() {
  // ── Track Freezer Door State ────────────────────────────
  bool doorOpen = (digitalRead(REED_SWITCH_PIN) == LOW);

  if (doorOpen && !doorWasOpen) {
    // Door just opened
    doorOpenStartMs = millis();
    doorWasOpen = true;
  } else if (!doorOpen && doorWasOpen) {
    // Door just closed — accumulate open duration
    cumulativeDoorOpenMs += (millis() - doorOpenStartMs);
    doorWasOpen = false;
  }

  // ── Telemetry Transmission ──────────────────────────────
  unsigned long now = millis();
  if (now - lastTelemetryMs >= TELEMETRY_INTERVAL_MS) {
    lastTelemetryMs = now;
    readAndTransmit();
  }
}

// ============================================================
//  READ ALL SENSORS & TRANSMIT
// ============================================================
void readAndTransmit() {
  Serial.println();
  Serial.println("Reading sensors...");

  // ── 1. Freezer Temperature (DS18B20) ───────────────────
  ds18b20.requestTemperatures();
  float freezerTemp = ds18b20.getTempCByIndex(0);
  if (freezerTemp == DEVICE_DISCONNECTED_C) {
    Serial.println("[WARN] DS18B20 disconnected! Using fallback -18.0°C");
    freezerTemp = -18.0;
  }

  // ── 2. Kitchen Humidity (DHT22) ─────────────────────────
  float humidity = dht.readHumidity();
  float ambientTemp = dht.readTemperature(); // Not sent, but logged
  if (isnan(humidity)) {
    Serial.println("[WARN] DHT22 read failed! Using fallback 45.0%");
    humidity = 45.0;
  }

  // ── 3. Water TDS (Analog) ──────────────────────────────
  int tdsRaw = analogRead(TDS_PIN);
  float tdsVoltage = (float)tdsRaw / TDS_ADC_RESOLUTION * TDS_VREF;
  // Convert voltage to TDS (ppm) using linear approximation
  // Formula varies by sensor; adjust TDS_FACTOR during calibration
  float waterTds = (133.42 * tdsVoltage * tdsVoltage * tdsVoltage
                    - 255.86 * tdsVoltage * tdsVoltage
                    + 857.39 * tdsVoltage) * TDS_FACTOR;
  if (waterTds < 0) waterTds = 0;

  // ── 4. Soap Uses (from interrupt counter) ───────────────
  int soapUses = soapUseCount;
  // Note: counter is cumulative. Reset after sync if desired:
  // soapUseCount = 0;

  // ── 5. Door Open Duration ──────────────────────────────
  unsigned long totalDoorMs = cumulativeDoorOpenMs;
  if (doorWasOpen) {
    // Door is currently open — add ongoing duration
    totalDoorMs += (millis() - doorOpenStartMs);
  }
  int doorOpenMinutes = (int)(totalDoorMs / 60000);

  // ── Print Telemetry Report ─────────────────────────────
  Serial.println("--- Telemetry Report ---");
  Serial.print("Freezer Temperature: ");
  Serial.print(freezerTemp, 1);
  Serial.println(" C");
  Serial.print("Water Quality (TDS): ");
  Serial.print(waterTds, 1);
  Serial.println(" ppm");
  Serial.print("Air Humidity:        ");
  Serial.print(humidity, 1);
  Serial.println(" %");
  if (!isnan(ambientTemp)) {
    Serial.print("Ambient Temperature: ");
    Serial.print(ambientTemp, 1);
    Serial.println(" C");
  }
  Serial.print("Soap Uses Registered: ");
  Serial.println(soapUses);
  Serial.print("Door Open Duration:  ");
  Serial.print(doorOpenMinutes);
  Serial.println(" mins");

  // ── Build JSON Payload ─────────────────────────────────
  StaticJsonDocument<256> doc;
  doc["freezer_temp"]        = round(freezerTemp * 10.0) / 10.0;
  doc["water_tds"]           = round(waterTds * 10.0) / 10.0;
  doc["humidity"]            = round(humidity * 10.0) / 10.0;
  doc["soap_uses"]           = soapUses;
  doc["door_open_duration"]  = doorOpenMinutes;
  doc["pos_orders"]          = posOrders;

  String jsonPayload;
  serializeJson(doc, jsonPayload);

  // ── Transmit via HTTP POST ─────────────────────────────
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("Pushing telemetry to Cloud...");

    HTTPClient http;
    http.begin(serverUrl);
    http.addHeader("Content-Type", "application/json");

    int httpResponseCode = http.POST(jsonPayload);

    if (httpResponseCode > 0) {
      Serial.print("Ingress complete. Response Code: ");
      Serial.println(httpResponseCode);

      String response = http.getString();
      Serial.print("Server Response: ");
      Serial.println(response);
    } else {
      Serial.print("[ERROR] HTTP POST failed. Error: ");
      Serial.println(http.errorToString(httpResponseCode));
    }

    http.end();
  } else {
    Serial.println("[ERROR] WiFi disconnected. Attempting reconnect...");
    WiFi.begin(ssid, password);
    int retries = 0;
    while (WiFi.status() != WL_CONNECTED && retries < 10) {
      delay(500);
      Serial.print(".");
      retries++;
    }
    if (WiFi.status() == WL_CONNECTED) {
      Serial.println("\n[OK] WiFi reconnected!");
    } else {
      Serial.println("\n[WARN] WiFi reconnect failed. Will retry next cycle.");
    }
  }
}

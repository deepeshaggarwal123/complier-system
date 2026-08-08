# 🛡️ JPureva: Hybrid Trust & Verification System

> **India's First Real-Time Food Safety Intelligence Platform**  
> IoT Sensors × AI Analytics × Unannounced Audits = Live Trust Score

---

## 📌 Table of Contents

1. [Project Overview](#-project-overview)
2. [System Architecture](#-system-architecture)
3. [Key Features](#-key-features)
4. [Folder Structure](#-folder-structure)
5. [Hardware Setup — ESP32 & Sensors](#-hardware-setup--esp32--sensors)
6. [Software Setup & Running](#-software-setup--running)
7. [Dashboard Guide (4 Tabs)](#-dashboard-guide-4-tabs)
8. [API Documentation](#-api-documentation)
9. [AI Engine — Deep Dive](#-ai-engine--deep-dive)
10. [Trust Score Calculation (FSSAI-Aligned)](#-trust-score-calculation-fssai-aligned)
11. [Alert System — 24/7 Monitoring](#-alert-system--247-monitoring)
12. [Combination Monitoring](#-combination-monitoring)
13. [Testing & Validation](#-testing--validation)
14. [Deployment Guide](#-deployment-guide)
15. [Tech Stack](#-tech-stack)
16. [License](#-license)

---

## 🎯 Project Overview

JPureva is a **tech-enabled food safety trust infrastructure (SaaS + IoT Hardware)** designed to solve the problem of static, paper-based FSSAI hygiene certifications.

### The Problem
- FSSAI licenses are **one-time** sticker-based inspections — valid for years, no real-time updates.
- A restaurant can pass inspection, then let hygiene degrade with **zero accountability**.
- Consumers scanning a Zomato/Swiggy page have **no way to verify** if the kitchen is actually safe today.
- Fake reviews and paid ratings can **mislead consumers** into eating at unsafe locations.

### The JPureva Solution
JPureva aggregates **three pillars of verification**:

| Pillar | Method | Weight |
|--------|--------|--------|
| 🏗️ Physical Inspection | Unannounced FSSAI-aligned audits by trained auditors | **35%** |
| 🧪 Lab Analysis | NABL-certified oil/bacteria/water reports | **30%** |
| 📡 IoT Sensors | 24/7 real-time ESP32 kitchen monitoring | **20%** |
| 🤖 AI Analytics | NLP review scraping, sentiment, bot detection | **15%** |

These produce a **live Trust Score (0–100%)** and a **color-coded badge**:
- 🟢 **GREEN** (≥80%) — Verified Safe
- 🟡 **YELLOW** (50–79%) — Under Review  
- 🔴 **RED** (<50% or Critical Override) — Badge Suspended

---

## 🏗️ System Architecture

```
┌─────────────────────────────────┐
│   ESP32 + IoT Sensors           │
│   (Kitchen Hardware Layer)      │
│                                 │
│   DS18B20 → Freezer Temp        │
│   TDS Sensor → Water Quality    │
│   DHT22 → Humidity              │
│   IR Proximity → Soap Counter   │
│   Reed Switch → Freezer Door    │
└──────────┬──────────────────────┘
           │ WiFi / HTTP POST (every 15 sec)
           ▼
┌──────────────────────────────────┐
│   FastAPI Backend (Python)       │
│                                  │
│   ├── /api/iot/ingress           │ ◄── ESP32 pushes JSON telemetry
│   ├── /api/reviews/submit        │ ◄── NLP review scraper / manual
│   ├── /api/audits/submit         │ ◄── Auditor physical inspection
│   ├── /api/lab/submit            │ ◄── NABL lab report upload
│   ├── /api/restaurant/status     │ ◄── Dashboard polling (3s)
│   └── /api/restaurant/reset      │ ◄── Database reset to baseline
│                                  │
│   ┌─────────────────────────┐    │
│   │  AI ENGINE              │    │
│   │  ├── Sentiment Analyzer │    │
│   │  ├── NLP Keyword Risk   │    │
│   │  ├── Fake Review Bot    │    │
│   │  ├── Spoilage Kinetics  │    │
│   │  └── Trust Score Engine │    │
│   └─────────────────────────┘    │
│                                  │
│   SQLite Database (jpureva.db)   │
└──────────┬───────────────────────┘
           │ JSON API
           ▼
┌──────────────────────────────────┐
│   Frontend Dashboard             │
│   (HTML + CSS + JavaScript)      │
│                                  │
│   Tab 1: Owner Dashboard         │  ← Live sensors, alerts, chart
│   Tab 2: Auditor Panel           │  ← Inspection forms, lab uploads
│   Tab 3: Consumer QR Badge       │  ← Mobile phone mockup view
│   Tab 4: AI Analytics            │  ← Review NLP, bot detector
│                                  │
│   ESP32 Hardware Simulator       │  ← Interactive slider panel
└──────────────────────────────────┘
```

---

## ✨ Key Features

### IoT Hardware Layer
- ❄️ **Freezer Temperature Monitoring** — DS18B20 waterproof probe, alerts if warm >5°C for >15 min
- 💧 **Water Quality (TDS)** — Gravity TDS sensor, safe 0–150 ppm, triggers RO Failure alert above 150
- 💨 **Kitchen Humidity** — DHT22 sensor, mold risk alert if humidity >85%
- 🧼 **Soap Usage Counter** — IR proximity sensor with interrupt-driven counting and debounce
- 🚪 **Freezer Door Monitor** — Magnetic reed switch tracks cumulative open duration

### AI Engine
- 🧠 **NLP Keyword Risk Scanner** — 14 food-safety keyword patterns with weighted scoring (0–95)
- 😊 **Sentiment Classifier** — Lexicon-based positive/negative analysis with safety overrides
- 🤖 **Fake Review Bot Detector** — Temporal clustering + text-similarity spam filter
- 📊 **Spoilage Probability Model** — Arrhenius-inspired bacterial growth kinetics formula
- 🎯 **Risk Predictor** — Multi-vector classification: LOW / MEDIUM / HIGH

### Trust Score Engine
- ⚖️ **FSSAI-Aligned Weighted Formula** — 35% audit + 30% lab + 20% IoT + 15% AI
- 🚨 **Critical Checkpoint Overrides** — Instant RED for E.coli, TDS>150, TPM≥25%, warm freezer
- 🔗 **Combination Monitoring** — Cross-sensor correlation alerts (door + temp, humidity + temp, etc.)
- 📢 **24/7 Audio Alerts** — Browser SpeechSynthesis reads critical alerts aloud

### Dashboard
- 🎨 **Premium Blue & Green UI** — Glassmorphism design, animated gradients, Inter/Outfit fonts
- 📱 **Consumer QR Badge View** — Mobile phone mockup showing what customers see when scanning
- 📈 **Real-Time Chart.js Graphs** — Live temperature and TDS telemetry timelines
- 🎛️ **ESP32 Hardware Simulator** — Interactive sliders to simulate all 5 sensor channels

---

## 📁 Folder Structure

```
esp32/
├── backend/
│   ├── __init__.py
│   ├── database.py          # SQLAlchemy ORM schemas
│   ├── ai_engine.py          # AI modules
│   └── app.py                # FastAPI server
│
├── frontend/
│   └── src/                 # React source
│
├── esp32_firmware/
│   └── esp32_firmware.ino     # Complete Arduino C++ code
│
├── jpureva.db                 # SQLite database
├── verify_scores.py           # Automated AI engine test suite
└── README.md                  # This file
```

---

## 🔌 Hardware Setup — ESP32 & Sensors

### Components Required

| # | Component | Model / Spec | Purpose | Est. Cost (INR) |
|---|-----------|-------------|---------|-----------------|
| 1 | Microcontroller | **ESP32 DevKit V1** (38-pin) | WiFi-enabled MCU | ₹350–500 |
| 2 | Temperature Sensor | **DS18B20** Waterproof Probe | Freezer monitoring | ₹80–150 |
| 3 | TDS Sensor | **Gravity TDS Sensor V1.0** | Water quality (ppm) | ₹200–400 |
| 4 | Humidity Sensor | **DHT22** (AM2302) | Kitchen humidity & temp | ₹120–200 |
| 5 | IR Proximity Sensor | **IR Obstacle Avoidance Module** | Soap dispenser counter | ₹30–60 |
| 6 | Door Sensor | **Magnetic Reed Switch** (NC type) | Freezer door open/close | ₹25–50 |
| 7 | Smoke & Gas Sensor | **MQ-2 Gas Sensor Module** | Smoke, LPG, methane, hydrogen | ₹90–180 |
| 8 | Air Quality Sensor | **MQ-135 Gas Sensor** | Ammonia, CO₂, spoilage off-gassing | ₹110–220 |
| 9 | Resistor | **4.7kΩ** (for DS18B20 pull-up) | OneWire bus pull-up | ₹2 |
| 10 | Breadboard + Jumper Wires | Standard | Prototyping connections | ₹50–100 |
| 11 | USB-C/Micro-USB Cable | For ESP32 programming | Flash firmware | ₹30–50 |
| 12 | 5V USB Power Adapter | 1A minimum | Power the ESP32 | ₹100–200 |

**Total Estimated Cost: ₹1,187 – ₹2,110** (~$14–$25 USD)

### Optional / Alternative Modules

These are listed in the dashboard's **Hardware Registry** as available but are not
wired into the default build:

| Component | Model | Why you'd fit it |
|-----------|-------|------------------|
| Budget temp & humidity | **DHT11** | Cheaper drop-in for the DHT22 on the same pin |
| High-accuracy temp & humidity | **SHT31 / AHT20** | Industrial-grade ±2 % RH logging over I²C |
| Industrial proximity | **M18 Inductive Proximity Sensor** | Conveyor / machine-cycle counting — needs a level shifter, its output swings above the ESP32's 3.3 V limit |

### Wiring Diagram (Pin-by-Pin)

```
                    ESP32 DevKit V1 (38-pin)
                   ┌────────────────────────┐
                   │                        │
    DS18B20 DATA ──┤ GPIO 4    ┌──────────┐ │
                   │           │   ESP32   │ │
    DHT22 DATA ────┤ GPIO 5    │          │ │
                   │           │  USB-C   │ │
    TDS ANALOG ────┤ GPIO 34   │  PORT    │ │
                   │           │          │ │
    IR SENSOR ─────┤ GPIO 35   │          │ │
                   │           └──────────┘ │
    REED SWITCH ───┤ GPIO 32                │
    MQ-2 ANALOG ───┤ GPIO 33                │
    MQ-135 ANALOG ─┤ GPIO 25                │
                   │                        │
    3.3V ──────────┤ 3V3                    │
    GND ───────────┤ GND                    │
                   └────────────────────────┘
```

#### Sensor 1: DS18B20 (Freezer Temperature)
```
DS18B20 Wire Color    →   ESP32 Pin
─────────────────────────────────────
Red (VCC)             →   3V3  (3.3V)
Black (GND)           →   GND
Yellow (DATA)         →   GPIO 4

⚠️ IMPORTANT: Connect a 4.7kΩ pull-up resistor 
   between DATA (GPIO 4) and VCC (3V3).
   This is required for the OneWire protocol.
```

#### Sensor 2: DHT22 (Humidity + Temperature)
```
DHT22 Pin             →   ESP32 Pin
─────────────────────────────────────
Pin 1 (VCC)           →   3V3  (3.3V)
Pin 2 (DATA)          →   GPIO 5
Pin 3 (NC)            →   Not connected
Pin 4 (GND)           →   GND

Note: Some DHT22 breakout boards include a 
      built-in pull-up resistor. If using a 
      bare sensor, add a 10kΩ pull-up between 
      DATA and VCC.
```

#### Sensor 3: Gravity TDS Sensor (Water Quality)
```
TDS Sensor Module     →   ESP32 Pin
─────────────────────────────────────
VCC (+)               →   3V3  (3.3V)
GND (-)               →   GND
Analog Out (A)        →   GPIO 34

Installation:
- Submerge the TDS probe in the water line 
  (RO outlet pipe or storage tank).
- Keep the probe vertical for accurate readings.
- Calibrate at 25°C with a known TDS solution.
```

#### Sensor 4: IR Proximity Sensor (Soap Counter)
```
IR Module Pin         →   ESP32 Pin
─────────────────────────────────────
VCC                   →   3V3  (3.3V)
GND                   →   GND
OUT (Digital)         →   GPIO 35

Installation:
- Mount facing the soap dispenser nozzle at 
  2–5 cm distance.
- Each hand wave = 1 trigger = 1 soap use.
- Firmware uses hardware interrupt (FALLING edge)
  with 2-second debounce to prevent double counts.
```

#### Sensor 5: Magnetic Reed Switch (Freezer Door)
```
Reed Switch Pin       →   ESP32 Pin
─────────────────────────────────────
Terminal 1            →   GPIO 32
Terminal 2            →   GND

Configuration:
- GPIO 32 uses INPUT_PULLUP mode (internal pull-up).
- When door is CLOSED (magnet aligned): Pin reads HIGH
- When door is OPEN (magnet separated): Pin reads LOW
- Firmware tracks cumulative open duration in minutes.

Installation:
- Mount reed switch on the freezer door frame.
- Mount the magnet on the freezer door itself.
- Ensure magnet and reed switch are <1cm apart when closed.
```

### Arduino IDE Setup & Flashing

#### Step 1: Install Arduino IDE
Download from: https://www.arduino.cc/en/software

#### Step 2: Add ESP32 Board Support
1. Open Arduino IDE → **File** → **Preferences**
2. In "Additional Board Manager URLs", paste:
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
3. Go to **Tools** → **Board** → **Boards Manager**
4. Search for `esp32` and install **"ESP32 by Espressif Systems"**

#### Step 3: Install Required Libraries
Go to **Sketch** → **Include Library** → **Manage Libraries** and install:

| Library | Author | Purpose |
|---------|--------|---------|
| `OneWire` | Paul Stoffregen | DS18B20 communication |
| `DallasTemperature` | Miles Burton | DS18B20 temperature reading |
| `DHT sensor library` | Adafruit | DHT22 humidity/temp reading |
| `ArduinoJson` | Benoit Blanchon | JSON payload construction |

> **Note:** The `WiFi` and `HTTPClient` libraries are built-in with the ESP32 board package.

#### Step 4: Configure the Firmware
Open `esp32_firmware/esp32_firmware.ino` and update these two lines:

```cpp
// WiFi Settings — Replace with your kitchen's WiFi network
const char* ssid = "YOUR_KITCHEN_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// Cloud Core API URL — Replace with your server's local IP
// Find your PC's IP: run 'ipconfig' on Windows or 'ifconfig' on Mac/Linux
const char* serverUrl = "http://192.168.1.XX:8000/api/iot/ingress";
```

#### Step 5: Flash the ESP32
1. Connect ESP32 via USB cable
2. Go to **Tools** → **Board** → Select **"ESP32 Dev Module"**
3. Go to **Tools** → **Port** → Select the COM port (e.g., COM3 or /dev/ttyUSB0)
4. Click **Upload** (→ button)
5. Hold the **BOOT** button on ESP32 during upload if required

#### Step 6: Verify via Serial Monitor
Open **Tools** → **Serial Monitor** (baud rate: 115200). You should see:
```
Initializing JPureva IoT Hardware Layer...
Connecting to SSID: YOUR_KITCHEN_WIFI_SSID
....
WiFi Connected successfully!
IP Address: 192.168.1.42
Reading sensors...
--- Telemetry Report ---
Freezer Temperature: -18.2 C
Water Quality (TDS): 45.0 ppm
Air Humidity:        42.0 %
Soap Uses Registered: 3
Door Open Duration:  0 mins
Pushing telemetry to Cloud...
Ingress complete. Response Code: 200
```

### Connecting ESP32 to JPureva Cloud

#### For Local Development (Same WiFi Network)
1. Start the FastAPI server on your PC: `python backend/app.py`
2. Note your PC's local IP (run `ipconfig` → look for "IPv4 Address")
3. Update `serverUrl` in the firmware to `http://<YOUR_PC_IP>:8000/api/iot/ingress`
4. Flash and reboot ESP32
5. The dashboard will show live sensor data updating every 15 seconds

#### For Production Deployment
1. Deploy the FastAPI backend to a cloud server (AWS / GCP / DigitalOcean)
2. Set `serverUrl` to `https://api.jpureva.com/api/iot/ingress`
3. Enable HTTPS and API key authentication
4. The ESP32 will transmit telemetry over the internet

#### Data Transmission Protocol
```
Every 15 seconds (configurable):
ESP32 → HTTP POST → /api/iot/ingress

JSON Payload:
{
  "freezer_temp": -18.2,      // float, °C
  "water_tds": 45.0,          // float, ppm
  "humidity": 42.0,           // float, %
  "soap_uses": 3,             // int, count since last sync
  "door_open_duration": 0,    // int, minutes
  "smoke_level": 38.0,        // float, ppm  (MQ-2,   optional)
  "air_quality": 92.0,        // float, ppm  (MQ-135, optional)
  "pos_orders": 100           // int, order count reference
}
```

> `smoke_level` and `air_quality` default to `0.0`, so firmware without the
> MQ-2/MQ-135 modules fitted can keep posting the original five-channel payload
> and will score exactly as before.

---

## 💻 Software Setup & Running

### 1. Prerequisites
- **Python 3.10+** installed (check: `python --version`)
- **pip** package manager (check: `pip --version`)
- **Node.js 18+** installed (check: `node -v`)

### 2. Install Dependencies & Run

#### Backend (Terminal 1)
```bash
pip install fastapi uvicorn pydantic sqlalchemy

```
The server will start on `http://localhost:8000`.

#### Frontend (Terminal 2)
```bash
cd frontend
npm install
npm run dev
```

### 3. Open the Dashboard
Open your browser and navigate to:
```
http://localhost:5173
```
The unified JPureva Dashboard launches with all 4 tabs ready.

### 4. Run AI Engine Tests
Validate all AI calculations, sentiment analysis, and cascading overrides:
```bash
python verify_scores.py
```

Expected output:
```
==================================================
JPUREVA AI ENGINE VALIDATION SUITE
==================================================

[TEST 1] Sentiment & NLP Keyword Risk Engine...         ✓ PASSED
[TEST 2] Fake Review Bot Pattern Detector...             ✓ PASSED
[TEST 3] Sensor Spoilage Probability Kinetics...         ✓ PASSED
[TEST 4] Trust Score Engine Cascading Rules & Overrides...✓ PASSED

==================================================
ALL TEST CASES PASSED SUCCESSFULLY!
==================================================
```

---

## 🖥️ Dashboard Guide (4 Tabs)

### Tab 1: 🏪 Owner Dashboard
The restaurant owner's real-time command center.

| Widget | Description |
|--------|-------------|
| **Live Trust Score** | Radial gauge showing current % and GREEN/YELLOW/RED badge |
| **Weight Breakdown** | Progress bars: Physical Inspection 35%, Lab 30%, IoT 20%, AI 15% |
| **Kitchen Telemetry Streams** | 5 live sensor cards: Freezer Temp, Water TDS, Humidity, Soap Uses, Door Status |
| **Telemetry Chart** | Chart.js line graph tracking temperature & TDS over time |
| **Live Alerts Log** | Real-time alert feed with CRITICAL/WARNING levels and audio announcements |
| **ESP32 Hardware Simulator** | Interactive sliders to simulate all 5 sensor channels without physical hardware |

### Tab 2: 📋 Auditor Panel
For trained FSSAI auditors conducting surprise inspections.

| Widget | Description |
|--------|-------------|
| **Surprise Physical Audit Logger** | Score input (0–100) + FSSAI checklist (pest control, hygiene training, waste, contamination) |
| **NABL Lab Analysis Upload** | TPM oil % input + E.coli bacteria toggle |
| **Database Maintenance** | Reset button to return to baseline seed values |

### Tab 3: 📱 Consumer QR Badge
What customers see when they scan the QR code at the restaurant entrance.

| Element | Description |
|---------|-------------|
| **Badge Graphic** | Animated circular badge — green checkmark, yellow hourglass, or red warning |
| **Trust Score** | Large percentage display |
| **Restaurant Name** | "Sapphire Grill & Kitchen" |
| **Safety Telemetry Indicators** | RO Water status, Cold Chain status, Audit status, Lab test status |

### Tab 4: 🧠 AI Analytics
The artificial intelligence engine's control panel.

| Widget | Description |
|--------|-------------|
| **Digital Sentiment Scraper Simulator** | Form to inject reviews from Google/Zomato/Swiggy |
| **AI Predicted Risk Level** | LOW / MEDIUM / HIGH classification |
| **Food Spoilage Probability** | Arrhenius kinetics model output (0–100%) |
| **Review Bot Filtered** | Count of reviews flagged as fake/spam |
| **NLP Analyzed Review Stream** | Full list of reviews with sentiment badges, risk scores, and bot flags |

---

## 📡 API Documentation

### Base URL
```
http://localhost:8000
```

### Endpoints

#### `GET /api/restaurant/status`
Returns the complete restaurant state including latest sensor data, reviews, alerts, and AI predictions.

#### `POST /api/iot/ingress`
Receives telemetry from ESP32 hardware (or simulator). Triggers score recalculation.

#### `POST /api/reviews/submit`
Submit a customer review for NLP analysis. Runs sentiment, risk scoring, and bot detection.

#### `POST /api/audits/submit`
Submit a physical inspection audit score.

#### `POST /api/lab/submit`
Upload NABL-certified lab test results.

#### `GET /api/alerts`
Returns all alerts (active and resolved) for the restaurant.

#### `POST /api/alerts/resolve/{alert_id}`
Mark a specific alert as resolved. Triggers score re-evaluation.

#### `POST /api/restaurant/reset`
Resets the database to initial baseline seed values.

---

## 🧠 AI Engine — Deep Dive

### Module 1: NLP Keyword Risk Scanner
Scans review text against 14 food-safety risk patterns using regex matching.

| Keyword Pattern | Risk Score |
|----------------|------------|
| `food poisoning` | 95.0 |
| `cockroach` | 90.0 |
| `lizard` | 95.0 |
| `diarrhoea / diarrhea` | 90.0 |
| `vomiting` | 85.0 |
| `stomach ache/pain/upset` | 80.0 |
| `expired` | 80.0 |
| `spoiled / rotten / stale` | 75.0 |
| `dirty / unhygienic / filthy` | 70.0 |
| `oil reused` | 70.0 |
| `sick` | 60.0 |
| `insect / bug / fly` | 50.0 |
| `smell / odor / stink` | 50.0 |
| `hair` | 40.0 |

Returns the **maximum** risk score found in the text.

### Module 2: Sentiment Classifier
Lexicon-based classification using curated positive and negative word lists.

- **Positive words:** great, awesome, amazing, delicious, tasty, clean, hygienic, fresh, etc.
- **Negative words:** bad, terrible, worst, horrible, dirty, stale, sick, poisoning, etc.
- **Safety overrides:** If "poisoning", "sick", "vomit", or "cockroach" are found → always Negative
- **Risk override:** If NLP risk score > 30 → always Negative

### Module 3: Fake Review Bot Detector
Analyzes temporal patterns and text similarity to identify bot attacks.

**Detection Rules:**
1. **Temporal density:** If ≥5 reviews arrive within a 10-minute window → suspicious
2. **Text similarity:** If ≥2 of those reviews have identical text → flagged as BOT
3. **Velocity spike:** If ≥8 reviews in 10 minutes from any source → flagged as BOT

Fake reviews are **excluded** from the trust score calculation, protecting restaurants from malicious competitor attacks.

### Module 4: Spoilage Probability Calculator
Uses an **Arrhenius-inspired bacterial growth kinetics** model:

```
For each temperature reading above 5°C (danger zone):
  growth_rate = 0.00116 × 2^((temp - 5.0) / 5.0)
  spoilage_factor += growth_rate × duration_in_minutes

Final probability = (1 - e^(-total_spoilage_factor)) × 100%
```

| Scenario | Output |
|----------|--------|
| -18°C for 6 hours | 0.0% |
| 5°C for 2 hours | ~12% |
| 18°C for 6 hours | ~92% |

### Module 5: Risk Predictor
Multi-vector classification using sensor compliance, audit, lab, and review data:

| Risk Level | Condition |
|-----------|-----------|
| **HIGH** | Sensor <60% OR Lab <60% OR Audit <50% OR Review risk >70 |
| **MEDIUM** | Sensor <80% OR Lab <80% OR Audit <75% OR Review risk >30 |
| **LOW** | All metrics above thresholds |

---

## ⚖️ Trust Score Calculation (FSSAI-Aligned)

### Step 1: Critical Checkpoint Filter (Instant RED Override)
Before any scoring, these conditions trigger an **immediate 0% RED badge**:

| Critical Check | Threshold | Alert Message |
|---------------|-----------|---------------|
| Water TDS | > 150 ppm | `CRITICAL: Unsafe water TDS. RO Failure!` |
| E. coli bacteria | Detected = true | `CRITICAL: E. coli detected! Severe hygiene breach.` |
| Freezer temp + duration | > 5°C AND > 15 min | `CRITICAL: Spoiled Food Risk!` |
| Oil TPM | ≥ 25% | `CRITICAL: Toxic Oil Reheating!` |

### Step 2: Weighted Multi-Vector Scoring
If no critical overrides, the score is calculated as:

```
Final Score = (Audit × 0.35) + (Lab × 0.30) + (IoT × 0.20) + (AI × 0.15)
```

#### IoT Sensor Compliance (7 sub-metrics averaged):
| Sub-metric | Safe Zone | Decay Formula |
|------------|-----------|---------------|
| Temperature | ≤ 0°C = 100% | 100 - (temp/10)×100 when >0°C |
| Water TDS | ≤ 100 ppm = 100% | 100 - ((tds-100)/50)×100 when >100 |
| Humidity | ≤ 80% = 100% | 100 - ((hum-80)/20)×100 when >80% |
| Soap Ratio | ≥10 uses = 100% | (uses/10)×100 when <10 |
| Door Duration | ≤ 5 min = 100% | 100 - ((dur-5)/40)×100 when >5 |
| Smoke / LPG (MQ-2) | ≤ 300 ppm = 100% | 100 - ((smoke-300)/500)×100 when >300 |
| Spoilage Gas (MQ-135) | ≤ 150 ppm = 100% | 100 - ((air-150)/250)×100 when >150 |

### Step 3: Status Badge Assignment
| Score Range | Status | Badge |
|-------------|--------|-------|
| ≥ 80% | GREEN | 🟢 Verified Safe |
| 50 – 79% | YELLOW | 🟡 Under Review |
| < 50% | RED | 🔴 Badge Suspended |

---

## 🚨 Alert System — 24/7 Monitoring

The system generates alerts at two severity levels:

### CRITICAL Alerts (Instant RED Override)
- Unsafe water quality (TDS > 150 ppm)
- E. coli bacteria detected
- Prolonged freezer warm period (>5°C for >15 min)
- Toxic oil reheating (TPM ≥ 25%)

### CRITICAL Alerts (Raised, but not score-zeroing)
- Combustible gas above 800 ppm on the MQ-2 — possible LPG leak or fire
- Air quality above 400 ppm on the MQ-135 — ammonia/CO₂ spike from decomposing stock

> These two raise a CRITICAL alert and pull down the IoT compliance pillar, but
> they are deliberately **not** part of the four FSSAI-aligned instant-RED
> checkpoints, which stay as originally specified and tested.

### WARNING Alerts (Score Reduction)
- Freezer temperature entering warm zone (>0°C)
- Elevated humidity (≥85%, mold risk)
- Low soap dispenser usage (hygiene deficiency)
- Freezer door left open (>10 min)
- Smoke above 300 ppm (extraction hood / burner check)
- Air quality above 150 ppm (ventilate the prep area)
- AI trend detection: temperature rising across 4 consecutive readings

### Audio Notifications
The dashboard uses the **Web Speech Synthesis API** to read CRITICAL alerts aloud through the browser's speakers, providing audible notifications even when the dashboard tab is in the background.

---

## 🔗 Combination Monitoring

JPureva monitors **cross-sensor correlations** to detect compound risk scenarios:

| Combination | Sensors | Alert |
|------------|---------|-------|
| **Cold Chain Breach** | Door Open + Warm Temp | "Freezer door OPEN AND temperature warm. Rapid spoiling risk!" |
| **Condensation Risk** | High Humidity + Warm Temp | "High humidity AND warm freezer. High condensation & mold risk!" |
| **Water + Hygiene** | Elevated TDS + Low Soap | "Elevated water TDS combined with poor handwashing!" |
| **Volume + Neglect** | High Orders + Low Soap | "Critical hand hygiene neglect during high order preparation!" |

---

## ✅ Testing & Validation

### Automated Test Suite
Run the comprehensive test suite:
```bash
python verify_scores.py
```

### Test Cases Covered

| Test | Scenario | Expected Result |
|------|----------|-----------------|
| **Sentiment Analysis** | "delicious hygienic food" | Positive sentiment, 0.0 risk |
| **NLP Risk Detection** | "food poisoning stomach ache" | Negative sentiment, 95.0 risk |
| **Cockroach Detection** | "cockroach near salad" | Negative sentiment, 90.0 risk |
| **Bot Detection (normal)** | 2 reviews in 10 min | Not flagged as bot |
| **Bot Detection (spam)** | 5 identical reviews in 10 min | Flagged as bot |
| **Spoilage (cold)** | -18°C for 6 hours | 0.0% probability |
| **Spoilage (warm)** | 18°C for 6 hours | ~92% probability |
| **Green Baseline** | All sensors normal | 95.5%, GREEN |
| **Water Override** | TDS = 180 ppm | 0.0%, RED |
| **E.coli Override** | E.coli = true | 0.0%, RED |
| **Freezer Override** | 12°C for 45 min | 0.0%, RED |
| **Oil Override** | TPM = 28.5% | 0.0%, RED |

---

## 🚀 Deployment Guide

### Local Development
```bash
pip install fastapi uvicorn sqlalchemy pydantic
python -m backend.app
# Visit http://localhost:8000
```

### Cloud Deployment
1. **AWS/GCP/Azure:** Deploy the Python/FastAPI app and serve the built React bundle
2. **Domain:** Point `api.jpureva.com` to the server
3. **HTTPS:** Use Let's Encrypt or cloud SSL certificates
4. **ESP32:** Update `serverUrl` to `https://api.jpureva.com/api/iot/ingress`
5. **Database:** Migrate from SQLite to PostgreSQL for production

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Microcontroller** | ESP32 DevKit V1 (Xtensa dual-core, WiFi + BLE) |
| **Firmware** | Arduino C++ with OneWire, DallasTemperature, DHT, ArduinoJson |
| **Backend** | Python 3.10+ with FastAPI, SQLAlchemy ORM, Pydantic |
| **Database** | SQLite (dev) / PostgreSQL (production) |
| **Frontend** | React (Vite) + JavaScript |
| **Charts** | Chart.js for real-time telemetry visualization |
| **Icons** | Emojis & native elements |
| **Fonts** | Google Fonts (Inter, Outfit) |
| **Audio** | Web Speech Synthesis API for alert announcements |
| **AI/NLP** | Custom Python rule-based engine (no external ML dependencies) |

---

## 📄 License

This project is part of the **JPureva** startup initiative.  
All rights reserved © 2026 JPureva Technologies.

---

> **Built with 💚 for India's food safety revolution.**  
> *Because every plate deserves proof, not just promises.*

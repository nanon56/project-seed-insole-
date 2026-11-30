/* Seed insole: two film pressure sensors -> laptop over Wi-Fi (POST /api/pressure).
   ESP32 Dev Module. Keep BOTH sensors unloaded during the startup baseline.
   Wiring: S1 GPIO34, S2 GPIO33 (ADC1 pins, which keep working while Wi-Fi is on).
   Raw value falls under pressure.

   The ESP32 only sees 2.4 GHz Wi-Fi. On an iPhone hotspot turn on
   Settings > Personal Hotspot > Maximize Compatibility, or the ESP32 never sees it.

   At boot the sketch scans and joins the hotspot by its broadcast name, so the
   iPhone's curly apostrophe (’) vs a straight one (') in WIFI_SSID no longer matters.
   It finds the laptop by its .local name, falling back to LAPTOP_IP. */
#include <WiFi.h>
#include <HTTPClient.h>
#include <ESPmDNS.h>

const char* WIFI_SSID = "Deanoooo's ifong";
const char* WIFI_PASSWORD = "deanoooo";
const char* LAPTOP_HOST = "Nanons-MacBook-Air"; // laptop's Local Hostname, without ".local"; "" to skip
const char* LAPTOP_IP = "172.20.10.2";          // fallback: laptop's IP on the hotspot
const uint16_t SERVER_PORT = 5174;
const char* DEVICE_TOKEN = ""; // only if SEED_DEVICE_TOKEN is set on the server

const int NUM_SENSORS = 2;
const int PINS[NUM_SENSORS] = {34, 33};
const int SAMPLES = 20;
const int THRESHOLD = 150;
int baseline[NUM_SENSORS] = {4095, 4095};

String ssidToJoin = WIFI_SSID;
String endpoint;
volatile uint8_t lastReason = 0;
uint8_t reportedReason = 0;
uint32_t lastAttempt = 0;
int postFailures = 0;
bool wasConnected = false;

int readAvg(int pin) {
  long sum = 0;
  for (int i = 0; i < SAMPLES; i++) { sum += analogRead(pin); delay(2); }
  return sum / SAMPLES;
}

// Lower-case, and treat curly quotes (UTF-8 E2 80 98/99) as a straight apostrophe.
String normSsid(const String& s) {
  String out;
  for (unsigned i = 0; i < s.length(); i++) {
    uint8_t c = s[i];
    if (c == 0xE2 && i + 2 < s.length() && (uint8_t)s[i + 1] == 0x80 &&
        ((uint8_t)s[i + 2] == 0x98 || (uint8_t)s[i + 2] == 0x99)) { out += '\''; i += 2; }
    else out += (char)tolower(c);
  }
  return out;
}

void scanForHotspot() {
  Serial.println("Scanning 2.4 GHz Wi-Fi...");
  int n = WiFi.scanNetworks();
  bool found = false;
  for (int i = 0; i < n; i++) {
    String s = WiFi.SSID(i);
    bool match = normSsid(s) == normSsid(WIFI_SSID);
    Serial.printf("  %s %-32s ch %2d  %4d dBm\n", match ? ">" : " ", s.c_str(), WiFi.channel(i), WiFi.RSSI(i));
    if (match && !found) { ssidToJoin = s; found = true; }
  }
  WiFi.scanDelete();
  if (!found)
    Serial.printf("\"%s\" is not visible on 2.4 GHz. On the iPhone: Personal Hotspot > "
                  "Maximize Compatibility ON, and keep that screen open.\n", WIFI_SSID);
  else if (ssidToJoin != WIFI_SSID)
    Serial.printf("Using the hotspot's exact name \"%s\" (differs from WIFI_SSID by apostrophe or case).\n", ssidToJoin.c_str());
}

const char* reasonText(uint8_t r) {
  switch (r) {
    case 201: return "hotspot not found: wrong name, or it is 5 GHz only (turn on Maximize Compatibility)";
    case 210: case 211: return "hotspot security not supported: turn on Maximize Compatibility";
    case 2: case 15: case 202: case 204: return "password rejected: check WIFI_PASSWORD";
    case 203: case 205: return "hotspot refused the connection: too many devices, or out of range";
    default: return "connection dropped";
  }
}

void onWiFiEvent(WiFiEvent_t event, WiFiEventInfo_t info) {
  if (event == ARDUINO_EVENT_WIFI_STA_DISCONNECTED) lastReason = info.wifi_sta_disconnected.reason;
}

void joinWiFi() {
  if (lastReason == 201 || lastReason == 210 || lastReason == 211) {
    WiFi.disconnect();
    scanForHotspot();
  }
  Serial.printf("Joining \"%s\"...\n", ssidToJoin.c_str());
  WiFi.begin(ssidToJoin.c_str(), WIFI_PASSWORD);
  lastAttempt = millis();
}

void resolveLaptop() {
  static bool mdnsStarted = false;
  IPAddress ip;
  if (strlen(LAPTOP_HOST)) {
    if (!mdnsStarted) mdnsStarted = MDNS.begin("seed-esp32");
    if (mdnsStarted) ip = MDNS.queryHost(LAPTOP_HOST, 2000);
  }
  if (ip.toString() == "0.0.0.0") {
    ip.fromString(LAPTOP_IP);
    if (strlen(LAPTOP_HOST)) Serial.printf("%s.local not found, using LAPTOP_IP\n", LAPTOP_HOST);
  }
  endpoint = String("http://") + ip.toString() + ":" + SERVER_PORT + "/api/pressure";
  Serial.printf("Sending to laptop: %s\n", endpoint.c_str());
}

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  for (int s = 0; s < NUM_SENSORS; s++) analogSetPinAttenuation(PINS[s], ADC_11db);
  delay(500);
  for (int s = 0; s < NUM_SENSORS; s++) {
    baseline[s] = readAvg(PINS[s]);
    Serial.printf("Baseline S%d (GPIO%d): %d\n", s + 1, PINS[s], baseline[s]);
  }
  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false); // steadier link to a phone hotspot
  WiFi.onEvent(onWiFiEvent);
  scanForHotspot();
  joinWiFi();
  Serial.println("Sensor readings continue while Wi-Fi connects.");
}

void sendReading(const int* values) {
  char body[384];
  snprintf(body, sizeof(body),
    "{\"version\":2,\"deviceMs\":%lu,\"deviceId\":\"seed-esp32\",\"sensors\":[{\"id\":1,\"pin\":%d,\"raw\":%d,\"baseline\":%d},{\"id\":2,\"pin\":%d,\"raw\":%d,\"baseline\":%d}]}",
    (unsigned long)millis(), PINS[0], values[0], baseline[0], PINS[1], values[1], baseline[1]);
  WiFiClient client;
  HTTPClient http;
  http.setConnectTimeout(1000); http.setTimeout(1000);
  if (!http.begin(client, endpoint)) { Serial.println("Check LAPTOP_IP / SERVER_PORT"); return; }
  http.addHeader("Content-Type", "application/json");
  if (strlen(DEVICE_TOKEN)) http.addHeader("X-Seed-Token", DEVICE_TOKEN);
  int result = http.POST(String(body));
  http.end();
  if (result == 200) { postFailures = 0; return; }
  Serial.printf("POST failed: %d %s\n", result, result < 0 ? http.errorToString(result).c_str() : "");
  if (result < 0 && ++postFailures % 10 == 0) {
    Serial.println("Laptop unreachable. Check: server running on port 5174 with host 0.0.0.0, "
                   "macOS firewall allows node, laptop on the same hotspot.");
    resolveLaptop(); // laptop IP may have changed
  }
}

void loop() {
  int values[NUM_SENSORS];
  for (int s = 0; s < NUM_SENSORS; s++) {
    int raw = readAvg(PINS[s]);
    values[s] = raw;
    int pressure = max(0, baseline[s] - raw);
    int percent = baseline[s] > 0 ? map(pressure, 0, baseline[s], 0, 100) : 0;
    Serial.printf("S%d | Raw: %4d | Pressure: %4d | %3d%% | %-8s    ",
      s + 1, raw, pressure, percent, pressure > THRESHOLD ? "PRESSED" : "released");
  }
  Serial.println();

  bool connected = WiFi.status() == WL_CONNECTED;
  if (connected && !wasConnected) {
    Serial.printf("Wi-Fi connected. ESP32 IP: %s\n", WiFi.localIP().toString().c_str());
    resolveLaptop();
  }
  if (!connected && wasConnected) Serial.println("Wi-Fi lost; sensor readings continue locally.");
  wasConnected = connected;

  if (lastReason != reportedReason) {
    reportedReason = lastReason;
    Serial.printf("Wi-Fi reason %u: %s\n", reportedReason, reasonText(reportedReason));
  }

  if (connected) sendReading(values);
  else if (millis() - lastAttempt > 15000) joinWiFi();
  delay(100);
}

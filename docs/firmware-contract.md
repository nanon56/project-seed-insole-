# Firmware contract: what each insole sends

This is what the app's Web Bluetooth adapter ([`app/src/sensors/webBluetooth.js`](../app/src/sensors/webBluetooth.js)) expects from our own ESP32 firmware. If we buy a ready-made insole system instead, its data does not have to look like this: write an adapter for it (see [sensor-integration.md](sensor-integration.md)).

## Hardware assumed

Each insole: an ESP32, 4 pressure sensors (FSRs) and 1 motion sensor (MPU6050 or similar).

| Point | Where on the foot | Number in the app |
| --- | --- | --- |
| `toe` | big toe | 1 |
| `ball` | ball of the foot | 2 |
| `arch` | outer arch (midfoot, outside edge) | 3 |
| `heel` | heel | 4 |

The motion sensor sits in the middle of the insole.

## Bluetooth Low Energy

| | Value |
| --- | --- |
| Advertised name | `Seed-L-<anything>` for the left insole, `Seed-R-<anything>` for the right |
| Sensor service | `5b85d09b-b6b9-4829-a068-cabcbc2d7b2d` |
| Data characteristic | `5b85d09b-b6b9-4829-a068-cabcbc2d7b2e`, **notify** |
| Battery | standard Battery Service `0x180F`, Battery Level `0x2A19` (read, notify if possible), 0–100 |
| Firmware version | standard Device Information `0x180A`, Firmware Revision String `0x2A26` |
| Serial number | standard Device Information `0x180A`, Serial Number String `0x2A25` |

The service and characteristic UUIDs are ours (randomly generated). Change them in both the firmware and `webBluetooth.js` together if needed. Battery and Device Information are optional: the app shows "–" without them.

Request an MTU of at least 29 bytes so one packet fits one notification. Chrome negotiates this automatically and the ESP32 BLE stacks (NimBLE, Bluedroid) support it.

## Data packet, version 1

One notification = one reading. Send **50 readings a second** per insole while worn (step detection needs at least 25). All numbers are **little-endian**. 26 bytes:

| Byte | Type | Field | Unit |
| --- | --- | --- | --- |
| 0 | uint8 | version | always `1` |
| 1 | uint8 | sequence | +1 per packet, wraps at 255 (lets the app spot lost packets) |
| 2–5 | uint32 | time | ms since the insole booted |
| 6–7 | uint16 | heel pressure | raw ADC, 0–4095 |
| 8–9 | uint16 | outer arch pressure | raw ADC, 0–4095 |
| 10–11 | uint16 | ball pressure | raw ADC, 0–4095 |
| 12–13 | uint16 | toe pressure | raw ADC, 0–4095 |
| 14–19 | int16 × 3 | acceleration x, y, z | milli-g (1 g = 1000) |
| 20–25 | int16 × 3 | rotation x, y, z | 0.1 degrees per second |

Higher ADC value = more pressure. If the circuit makes it the other way round, invert it in firmware.

The app rejects packets that are too short or have another version, and logs a warning. Any change to the layout must bump the version and update `decodePacket()` in [`app/src/sensors/packet.js`](../app/src/sensors/packet.js). Its tests in `sensors.test.js` show how a packet is built byte by byte.

### Example (C, ESP32)

```c
typedef struct __attribute__((packed)) {
  uint8_t  version;      // 1
  uint8_t  seq;
  uint32_t ms;           // millis()
  uint16_t heel, arch, ball, toe;   // analogRead(), 0..4095
  int16_t  ax, ay, az;   // milli-g
  int16_t  gx, gy, gz;   // 0.1 deg/s
} SeedPacket;            // sizeof == 26; ESP32 is little-endian already

static_assert(sizeof(SeedPacket) == 26, "packet layout");
```

## Calibration

The app calibrates during the setup walk (20 steps): it records raw readings and takes each sensor's low point (2nd percentile, when the foot is in the air) as its zero. A sensor whose readings barely change during the walk is reported as possibly broken or not under the foot. Calibration is saved on the phone.

Known gap: FSRs are not linear. The app converts raw readings to load as a straight line from zero to 4095. For accurate left–right balance, measure each sensor's force curve, or calibrate with a known weight, and update `toFrame()` in `packet.js`.

## Not in the contract yet

These need firmware commands and are simulated in the app today: sensor self-check, "find my insole" (blink the light), firmware update, storing steps on the insole while the phone is away, and syncing them later.

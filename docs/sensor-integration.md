# Connecting real insoles

The app is built so the insole hardware can change without touching the screens. Everything about sensors lives in [`app/src/sensors/`](../app/src/sensors/). Today it runs on a built-in simulator. A Web Bluetooth adapter for our own ESP32 firmware is ready and has been tested against a fake Bluetooth device, not yet against real hardware.

## How data flows

```
insole hardware
   │  vendor format (our ESP32 packet, or a vendor SDK / API)
   ▼
adapter  ── simulated.js / webBluetooth.js / yourVendor.js
   │  SensorFrame: one reading, one insole, in the app's own units
   ▼
sensors/index.js  ── picks the adapter (VITE_SENSORS), React hooks
   ├─ useInsoles()     connection, battery, firmware, serial per insole
   ├─ useLive(on)      live load per sensor for the Insoles screens
   ├─ useStepCount(on) steps during the calibration walk
   └─ useSensorDay()   today's measured values (summary.js)
   ▼
store.jsx  ── merges measured values into `today`, computes the Movement Score
   ▼
screens/*.jsx
```

| File | What it is |
| --- | --- |
| `contract.js` | The data contract: `SensorFrame`, `SideStatus` and the `SensorAdapter` interface, as JSDoc types VS Code checks |
| `packet.js` | Our ESP32 packet decoder and calibration. See [firmware-contract.md](firmware-contract.md) |
| `simulated.js` | Simulated walking insoles. Default, drives the demo and the prototype controls in Me |
| `webBluetooth.js` | Real insoles over Bluetooth Low Energy in Chrome or Edge |
| `summary.js` | Turns frames into the day's steps, walking time, rhythm, left–right share, pressure per point and step evenness |
| `sensors.test.js` | Tests for the decoder, calibration and step counting |

## The data contract

Every adapter produces these shapes. Screens never see anything else.

```js
// SensorFrame: one reading from one insole, ideally 50 a second
{
  side: 'left',                // or 'right'
  t: 1764400000000,            // phone time when received, ms
  deviceMs: 123456,            // insole clock, ms: used for step timing
  pressure: { heel: 62, arch: 8, ball: 30, toe: 4 },  // 0-100 % of sensor range, zero offset removed
  accel: [0.01, -0.02, 1.0],   // g
  gyro: [1.5, -250, 0],        // degrees / s
}

// SideStatus: one per insole
{ link: 'connected', battery: 78, firmware: '1.2.0', serial: 'SD-L-20431' }
// link: 'connected' | 'connecting' | 'disconnected'; battery, firmware, serial may be null
```

The adapter interface, in full in `contract.js`:

| Member | Does |
| --- | --- |
| `name` | Adapter id, as used in `VITE_SENSORS` |
| `needsTap` | `true` if `connect()` must be called straight from a tap. Browsers only open the Bluetooth chooser inside one. The pairing screen then shows a Find button per insole |
| `status` | `{ left, right }` of `SideStatus`. Replace it on every change, never mutate it |
| `connect(side)` | Promise. Rejects if the user cancels or the insole can't be reached |
| `disconnect(side)` | |
| `onFrame(fn)` | Calls `fn(frame)` for each reading. Returns an unsubscribe function |
| `onStatus(fn)` | Calls `fn()` when `status` changes. Returns an unsubscribe function |
| `startCalibration()` | Starts recording for the setup walk. Returns `finish()`, which saves the calibration and lists sensors that barely moved |

`createHub()` in `contract.js` does the listener bookkeeping, so an adapter is mostly translation.

## Run against real insoles

1. Flash firmware that follows [firmware-contract.md](firmware-contract.md).
2. In VS Code, run **App in Chrome (real insoles, Web Bluetooth)** from Run and Debug. Or in a terminal:
   ```bash
   cd app
   VITE_SENSORS=web-bluetooth npm run dev
   ```
   Or copy `app/.env.example` to `app/.env.local` and set `VITE_SENSORS=web-bluetooth`.
3. Open http://localhost:5173 in Chrome or Edge. Go through setup: on **Pair your insoles**, tap **Find left** and **Find right** and pick each insole in the browser's list. Then do the calibration walk.
4. **Me > Prototype controls** has no effect in this mode. The insoles' real state is shown.

Web Bluetooth needs a secure page: `localhost` or `https`. A phone opening `http://<your-computer-ip>:5173` will not get Bluetooth. To test on an Android phone, plug it in by USB, open `chrome://inspect` on the computer, add port forwarding 5173 → localhost:5173, and open `http://localhost:5173` on the phone.

**iPhone:** Safari and every iOS browser have no Web Bluetooth. A production iPhone app needs a native Bluetooth adapter, for example by wrapping this app with Capacitor and the `@capacitor-community/bluetooth-le` plugin, and writing a `capacitorBle.js` adapter that reuses `decodePacket()` and `toFrame()`.

## Add another insole vendor

If we buy a ready-made insole system, its data arrives through its SDK, its Bluetooth format or its cloud API. To support it:

1. Create `app/src/sensors/<vendor>.js` exporting `create<Vendor>Adapter()` that returns a `SensorAdapter`. Start from `webBluetooth.js` for Bluetooth, or `simulated.js` for anything else. Add `// @ts-check` at the top so VS Code checks it against the contract.
2. Translate the vendor's readings into `SensorFrame`:
   - Map their pressure zones to our four points: `heel`, `arch` (outer midfoot), `ball`, `toe`. If they have more zones, sum the ones that cover each area. If they have fewer, the missing points read 0 and the area shows empty. Note it in the adapter.
   - Scale pressure to 0–100 of the sensor's range, with the same scale on both feet so left–right balance compares fairly.
   - Use their device timestamp for `deviceMs` if they give one.
3. If the vendor already gives steps or cadence, it can be simpler to use them. Return them from your own `useSensorDay` source, in the same shape as `createDay().result()` in `summary.js`.
4. Register it in `ADAPTERS` in `app/src/sensors/index.js` and run with `VITE_SENSORS=<vendor>`.
5. Add a test next to `sensors.test.js` that feeds a recorded sample from the vendor through your adapter's translation.

Screens, metrics and the Movement Score don't change.

## What is real and what is still sample data

| Area | With `VITE_SENSORS=web-bluetooth` |
| --- | --- |
| Pairing, reconnecting, connection status | Real |
| Battery, firmware, serial | Real, if the firmware exposes the standard services |
| Live readings on Insoles and Sensors | Real |
| Calibration walk | Real: counts real steps and saves zero offsets |
| Today: steps, walking time, active minutes, rhythm, left–right share, pressure per point, step evenness | Real, from frames received **while the app is open** |
| Foot posture | Sample data. Needs a validated formula |
| History (past days and weeks), score trend, insight texts | Sample data in `app/src/data/mock.js` |
| Walking change after a sport | Off. Needs detection that compares today with the usual week |
| Sensor self-check, find my insole, firmware update | Simulated. Need firmware commands |
| "Synced at 14:36", "Last seen 2 hours ago" | Sample text |

## Next steps for engineers

1. **Record real walks.** Save raw frames from a few people walking, standing and climbing stairs. Use them to tune the thresholds at the top of `summary.js` (heel-strike levels, minimum steps for a walking minute, step evenness scale). They are first guesses that only work on the simulator.
2. **FSR force curve.** Replace the straight-line conversion in `toFrame()` with the sensor's real curve, or calibrate with a known weight. Left–right balance depends on it.
3. **Storage and sync.** Steps taken while the phone is away are lost today, and the day resets when the app reloads. Store per-minute counts on the insole, or send them to a sync service, then replace `days` in `mock.js` with real history in the same shape.
4. **Lost packets.** Count gaps in the packet sequence number to show signal quality (TODO in `webBluetooth.js`).
5. **Reconnect at launch.** Use `navigator.bluetooth.getDevices()` where supported, so the user doesn't pick the insoles again after every reload.
6. **Native app.** Decide between a Capacitor wrapper and a full native app before the iPhone release.

Search the code for `TODO` and `shortcut:` for the exact places.

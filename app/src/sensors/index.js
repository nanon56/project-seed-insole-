// The one place screens get sensor data from. Pick the adapter with VITE_SENSORS (see app/.env.example).
import { useEffect, useState, useSyncExternalStore } from 'react';
import { createSimulatedAdapter } from './simulated.js';
import { createWebBluetoothAdapter } from './webBluetooth.js';
import { createDay } from './summary.js';

const ADAPTERS = { simulated: createSimulatedAdapter, 'web-bluetooth': createWebBluetoothAdapter };
const name = import.meta.env.VITE_SENSORS || 'simulated';
if (!ADAPTERS[name]) throw new Error(`Unknown VITE_SENSORS "${name}". Use one of: ${Object.keys(ADAPTERS).join(', ')}`);

/** @type {import('./contract.js').SensorAdapter & { simulate?: Function }} */
export const sensors = ADAPTERS[name]();
export const simulated = name === 'simulated';

/** Connection, battery, firmware and serial for both insoles; re-renders on change. */
export const useInsoles = () => useSyncExternalStore(sensors.onStatus, () => sensors.status);

const OFF = { left: null, right: null };
// Live readings show how hard each point is pressed right now; motion shows how fast the foot turns
const live = (f) => ({ ...f.pressure, motion: Math.min(100, Math.round(Math.hypot(...f.gyro) / 3)) });

/** Live 0-100 values per sensor and side, about 10 times a second while `on`. */
export function useLive(on) {
  const [v, setV] = useState(OFF);
  useEffect(() => {
    if (!on) return;
    let latest = OFF;
    const off = sensors.onFrame((f) => { latest = { ...latest, [f.side]: live(f) }; });
    const id = setInterval(() => setV(latest), 100);
    return () => { off(); clearInterval(id); };
  }, [on]);
  return on ? v : OFF;
}

/** Counts steps from live frames while `on` (the calibration walk). */
export function useStepCount(on) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!on) return;
    const day = createDay();
    const off = sensors.onFrame(day.add);
    const id = setInterval(() => setN(day.result().steps), 200);
    return () => { off(); clearInterval(id); };
  }, [on]);
  return n;
}

// Real insoles: today's measured values come from frames seen since the app opened. The simulator keeps the demo day.
// shortcut: resets on reload and misses walks while the app is closed; upgrade with step storage on the insole plus a sync service.
const day = simulated ? null : createDay();
if (day) sensors.onFrame(day.add);

/** Today's values measured so far, or null with the simulator. Fields without data yet are undefined. */
export function useSensorDay() {
  const [r, setR] = useState(() => day?.result() ?? null);
  useEffect(() => {
    if (!day) return;
    const id = setInterval(() => setR(day.result()), 5000);
    return () => clearInterval(id);
  }, []);
  return r;
}

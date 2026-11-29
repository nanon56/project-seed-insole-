// @ts-check
// Reference wire format for our own ESP32 firmware, documented in docs/firmware-contract.md.
// A vendor with its own format gets its own decoder; only the SensorFrame it produces must match.
import { POINTS } from './contract.js';

export const PACKET_VERSION = 1;
export const PACKET_BYTES = 26;
const ADC_MAX = 4095; // ESP32 12-bit ADC

/** @typedef {Record<import('./contract.js').PressurePoint, number>} Pressures */
/** @typedef {{ seq: number, deviceMs: number, raw: Pressures, accel: [number, number, number], gyro: [number, number, number] }} Packet */
/** @typedef {Record<import('./contract.js').PressurePoint, { zero: number, full: number }>} Calibration */

// shortcut: linear ADC to load, while FSRs are non-linear; upgrade with the sensor's force curve or a known-weight calibration.
/** @type {Calibration} */
export const DEFAULT_CAL = /** @type {Calibration} */ (Object.fromEntries(POINTS.map((p) => [p, { zero: 0, full: ADC_MAX }])));

/**
 * Bytes from the data characteristic to numbers. Throws on anything that isn't a v1 packet.
 * @param {DataView} view
 * @returns {Packet}
 */
export function decodePacket(view) {
  if (view.byteLength < PACKET_BYTES) throw new Error(`Packet is ${view.byteLength} bytes, expected ${PACKET_BYTES}`);
  const version = view.getUint8(0);
  if (version !== PACKET_VERSION) throw new Error(`Packet version ${version}, this app reads ${PACKET_VERSION}`);
  const u16 = (o) => view.getUint16(o, true);
  const i16 = (o) => view.getInt16(o, true);
  return {
    seq: view.getUint8(1),
    deviceMs: view.getUint32(2, true),
    raw: { heel: u16(6), arch: u16(8), ball: u16(10), toe: u16(12) },
    accel: [i16(14) / 1000, i16(16) / 1000, i16(18) / 1000], // mg to g
    gyro: [i16(20) / 10, i16(22) / 10, i16(24) / 10], // 0.1 deg/s to deg/s
  };
}

/**
 * @param {import('./contract.js').Side} side
 * @param {Packet} p
 * @param {Calibration} cal
 * @returns {import('./contract.js').SensorFrame}
 */
export function toFrame(side, p, cal, t = Date.now()) {
  const pressure = /** @type {Pressures} */ ({});
  for (const k of POINTS) {
    const { zero, full } = cal[k];
    pressure[k] = Math.max(0, Math.min(100, Math.round(((p.raw[k] - zero) / (full - zero)) * 100)));
  }
  return { side, t, deviceMs: p.deviceMs, pressure, accel: p.accel, gyro: p.gyro };
}

/**
 * Zero offsets from the raw readings of a calibration walk: each foot spends ~40% of a walk in the air,
 * so a low percentile is that sensor's unloaded reading.
 * @param {Pressures[]} samples
 * @returns {{ cal: Calibration, flat: string[] }} flat: sensors that barely changed, likely broken or not under the foot
 */
export function calibrationFrom(samples) {
  const cal = /** @type {Calibration} */ ({});
  const flat = [];
  for (const k of POINTS) {
    const v = samples.map((s) => s[k]).sort((a, b) => a - b);
    const pct = (q) => v[Math.min(v.length - 1, Math.floor(q * v.length))];
    if (!v.length || pct(0.98) - pct(0.02) < 50) { flat.push(k); cal[k] = DEFAULT_CAL[k]; continue; }
    cal[k] = { zero: pct(0.02), full: ADC_MAX };
  }
  return { cal, flat };
}

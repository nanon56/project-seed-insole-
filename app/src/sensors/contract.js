// @ts-check
// The app-side sensor contract. Every adapter (simulated, Web Bluetooth, a vendor SDK) turns its
// device data into these shapes, so screens and metrics never see a vendor format.
// See docs/sensor-integration.md.

/** @typedef {'left' | 'right'} Side */
/** @typedef {'heel' | 'arch' | 'ball' | 'toe'} PressurePoint */

/**
 * One reading from one insole. Aim for 50 readings a second per insole.
 * @typedef {object} SensorFrame
 * @property {Side} side
 * @property {number} t         phone time when received, ms since epoch
 * @property {number} deviceMs  the insole's own clock in ms; used for step timing, so radio delays don't skew it
 * @property {Record<PressurePoint, number>} pressure  load at each point, 0-100 % of the sensor's range after its zero offset is removed
 * @property {[number, number, number]} accel  acceleration, g
 * @property {[number, number, number]} gyro   rotation, degrees per second
 */

/**
 * @typedef {object} SideStatus
 * @property {'connected' | 'connecting' | 'disconnected'} link
 * @property {number | null} battery  0-100, null when the insole doesn't report it
 * @property {string | null} firmware
 * @property {string | null} serial
 */

/**
 * What every adapter implements.
 * @typedef {object} SensorAdapter
 * @property {string} name
 * @property {boolean} needsTap  true when connect() must be called from a tap (the browser's Bluetooth chooser)
 * @property {Record<Side, SideStatus>} status  replaced, never mutated, on each change
 * @property {(side: Side) => Promise<void>} connect  rejects when the user cancels or the insole can't be reached
 * @property {(side: Side) => void} disconnect
 * @property {(fn: (frame: SensorFrame) => void) => () => void} onFrame   returns unsubscribe
 * @property {(fn: () => void) => () => void} onStatus                   returns unsubscribe
 * @property {() => () => string[]} startCalibration  call before the calibration walk; the returned finish() saves it and lists sensors that barely moved
 */

export const SIDES = /** @type {const} */ (['left', 'right']);
export const POINTS = /** @type {const} */ (['heel', 'arch', 'ball', 'toe']);

/** @returns {SideStatus} */
export const offline = () => ({ link: 'disconnected', battery: null, firmware: null, serial: null });

// Listener bookkeeping shared by adapters
export function createHub() {
  /** @type {Record<Side, SideStatus>} */
  let status = { left: offline(), right: offline() };
  /** @type {Set<(f: SensorFrame) => void>} */
  const frames = new Set();
  /** @type {Set<() => void>} */
  const statuses = new Set();
  return {
    frames,
    get status() { return status; },
    /** @param {Side} side @param {Partial<SideStatus>} patch */
    setStatus(side, patch) {
      status = { ...status, [side]: { ...status[side], ...patch } };
      statuses.forEach((fn) => fn());
    },
    /** @param {SensorFrame} f */
    frame(f) { frames.forEach((fn) => fn(f)); },
    /** @param {(f: SensorFrame) => void} fn */
    onFrame(fn) { frames.add(fn); return () => { frames.delete(fn); }; },
    /** @param {() => void} fn */
    onStatus(fn) { statuses.add(fn); return () => { statuses.delete(fn); }; },
  };
}

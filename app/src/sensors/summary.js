// @ts-check
// Turns a stream of SensorFrames into the day fields the screens read (the shape of days[] in data/mock.js).
// shortcut: thresholds are first guesses for a 50 Hz stream; tune them with recorded walks from the real insoles.
import { POINTS } from './contract.js';

const ON = 50; // heel load % that counts as a heel strike
const OFF = 20; // heel must drop below this before the next strike, so noise near ON isn't counted twice
const WALK_MIN_STEPS = 40; // a minute with fewer steps is not walking time
const MAX_STRIDE_MS = 2500; // a longer gap between strikes of one foot is a pause, not a stride

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));

export function createDay() {
  const foot = () => ({ down: false, last: /** @type {number | null} */ (null), load: { heel: 0, arch: 0, ball: 0, toe: 0 } });
  const feet = { left: foot(), right: foot() };
  /** @type {Map<number, number>} steps per minute */
  const minutes = new Map();
  /** @type {number[]} */
  const strides = [];
  let steps = 0;

  /** @param {import('./contract.js').SensorFrame} f */
  function add(f) {
    const s = feet[f.side];
    for (const k of POINTS) s.load[k] += f.pressure[k];
    if (!s.down && f.pressure.heel >= ON) {
      s.down = true;
      steps++;
      const m = Math.floor(f.t / 60000);
      minutes.set(m, (minutes.get(m) ?? 0) + 1);
      const gap = s.last == null ? 0 : f.deviceMs - s.last;
      if (gap > 0 && gap < MAX_STRIDE_MS) strides.push(gap); // gap <= 0: the insole restarted and its clock began again
      s.last = f.deviceMs;
    } else if (s.down && f.pressure.heel < OFF) s.down = false;
  }

  // Fields stay undefined until there is data for them, so callers can keep their fallback
  function result() {
    const walking = [...minutes.values()].filter((n) => n >= WALK_MIN_STEPS);
    const total = (s) => POINTS.reduce((a, k) => a + s.load[k], 0);
    const L = total(feet.left), R = total(feet.right);
    const share = (s) => (total(s) ? Object.fromEntries(POINTS.map((k) => [k, Math.round((s.load[k] / total(s)) * 100)])) : undefined);
    const mean = strides.reduce((a, b) => a + b, 0) / strides.length;
    const cv = Math.sqrt(strides.reduce((a, b) => a + (b - mean) ** 2, 0) / strides.length) / mean;
    return {
      steps,
      walkMin: walking.length,
      activeMin: walking.length, // shortcut: walking only; other activity needs its own detection
      rhythm: walking.length ? Math.round(walking.reduce((a, b) => a + b, 0) / walking.length) : undefined,
      // Needs both feet; each sensor is a share of the same range, so the feet compare directly
      leftShare: L && R ? Math.round((L / (L + R)) * 100) : undefined,
      pressure: share(feet.left) && share(feet.right) ? { left: share(feet.left), right: share(feet.right) } : undefined,
      // Estimated: 100 when every stride takes the same time; each 1% of variation costs 5 points
      evenness: strides.length >= 10 ? clamp(100 - cv * 500) : undefined,
      // TODO: posture (foot loading vs balanced) needs a validated formula; the app keeps its last value until then
    };
  }

  return { add, result };
}

// @ts-check
// Simulated insoles: drives the prototype with no hardware. Same interface as a real adapter.
import { createHub, SIDES } from './contract.js';
import { device } from '../data/mock.js';

const STRIDE_MS = 1200; // one stride per foot, 100 steps a minute for both feet
const RATE_MS = 100;

/**
 * A walking cycle: load rolls heel, outer arch, ball, toe. The right foot is half a stride behind.
 * @param {import('./contract.js').Side} side
 * @param {number} ms
 * @returns {import('./contract.js').SensorFrame}
 */
export function simFrame(side, ms) {
  const phase = ((ms + (side === 'right' ? STRIDE_MS / 2 : 0)) % STRIDE_MS) / STRIDE_MS;
  const wave = (c, w = 1) => Math.round(Math.max(0, Math.cos((phase - c) * 2 * Math.PI)) * 100 * w);
  const swing = Math.sin(phase * 2 * Math.PI);
  return {
    side, t: ms, deviceMs: ms,
    pressure: { heel: wave(0.1), arch: wave(0.3, 0.5), ball: wave(0.5), toe: wave(0.65, 0.6) },
    accel: [0.2 * swing, 0, 1], gyro: [0, 250 * swing, 0],
  };
}

/** @returns {import('./contract.js').SensorAdapter & { simulate: (right: 'connected' | 'low' | 'off') => void }} */
export function createSimulatedAdapter() {
  const hub = createHub();
  const info = (side) => ({ link: /** @type {const} */ ('connected'), battery: device[side].battery, firmware: device[side].firmware, serial: device[side].serial });
  for (const side of SIDES) hub.setStatus(side, info(side));

  // Frames only flow while a screen listens
  let timer = null;
  const tick = () => { const now = Date.now(); for (const s of SIDES) if (hub.status[s].link === 'connected') hub.frame(simFrame(s, now)); };

  return {
    name: 'simulated',
    needsTap: false,
    get status() { return hub.status; },
    connect(side) {
      hub.setStatus(side, { link: 'connecting' });
      return new Promise((done) => setTimeout(() => { hub.setStatus(side, info(side)); done(); }, side === 'left' ? 1200 : 1800));
    },
    disconnect(side) { hub.setStatus(side, { link: 'disconnected' }); },
    onFrame(fn) {
      const off = hub.onFrame(fn);
      timer ??= setInterval(tick, RATE_MS);
      return () => { off(); if (!hub.frames.size) { clearInterval(timer); timer = null; } };
    },
    onStatus: hub.onStatus,
    startCalibration: () => () => [],
    // Me > Prototype controls: the states of the right insole
    simulate(right) {
      hub.setStatus('right', right === 'off' ? { link: 'disconnected' } : { ...info('right'), battery: right === 'low' ? 12 : device.right.battery });
    },
  };
}

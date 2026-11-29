import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodePacket, toFrame, calibrationFrom, DEFAULT_CAL, PACKET_BYTES } from './packet.js';
import { createDay } from './summary.js';
import { simFrame } from './simulated.js';

// Builds a packet the way docs/firmware-contract.md says the firmware does
function packet({ version = 1, seq = 7, ms = 123456, raw = [2048, 100, 3000, 4095], accel = [10, -20, 1000], gyro = [15, -2500, 0] } = {}) {
  const v = new DataView(new ArrayBuffer(PACKET_BYTES));
  v.setUint8(0, version); v.setUint8(1, seq); v.setUint32(2, ms, true);
  raw.forEach((x, i) => v.setUint16(6 + i * 2, x, true));
  accel.forEach((x, i) => v.setInt16(14 + i * 2, x, true));
  gyro.forEach((x, i) => v.setInt16(20 + i * 2, x, true));
  return v;
}

test('decodes a v1 packet', () => {
  const p = decodePacket(packet());
  assert.deepEqual(p, { seq: 7, deviceMs: 123456, raw: { heel: 2048, arch: 100, ball: 3000, toe: 4095 }, accel: [0.01, -0.02, 1], gyro: [1.5, -250, 0] });
});

test('rejects short packets and other versions', () => {
  assert.throws(() => decodePacket(new DataView(new ArrayBuffer(20))), /20 bytes/);
  assert.throws(() => decodePacket(packet({ version: 2 })), /version 2/);
});

test('calibration removes each sensor’s zero offset and flags flat sensors', () => {
  const samples = Array.from({ length: 200 }, (_, i) => ({ heel: i % 2 ? 300 : 3000, arch: 500, ball: 200 + (i % 20) * 100, toe: 100 + (i % 10) * 40 }));
  const { cal, flat } = calibrationFrom(samples);
  assert.equal(cal.heel.zero, 300);
  assert.deepEqual(flat, ['arch']);
  assert.deepEqual(cal.arch, DEFAULT_CAL.arch);
  const f = toFrame('left', decodePacket(packet({ raw: [300, 4095, 200, 0] })), cal, 1);
  assert.deepEqual(f.pressure, { heel: 0, arch: 100, ball: 0, toe: 0 });
});

test('two minutes of simulated walking reads as 100 even steps a minute', () => {
  const day = createDay();
  const start = 60000 * 1000; // on a minute boundary
  for (let ms = 0; ms < 120000; ms += 20) for (const side of ['left', 'right']) day.add(simFrame(side, start + ms)); // 50 Hz
  const r = day.result();
  assert.ok(Math.abs(r.steps - 200) <= 2, `steps ${r.steps}`);
  assert.equal(r.walkMin, 2);
  assert.ok(Math.abs(r.rhythm - 100) <= 1, `rhythm ${r.rhythm}`);
  assert.equal(r.leftShare, 50);
  assert.ok(r.evenness >= 95, `evenness ${r.evenness}`);
  assert.equal(r.pressure.left.heel, r.pressure.right.heel);
});

test('an insole restart does not hide uneven steps', () => {
  // Strides alternate 1.0 s and 1.4 s. Halfway, the insole restarts and its clock begins again at 0.
  const walk = (day, clock, t) => {
    for (let i = 0; i < 60; i++) {
      day.add({ side: 'left', t, deviceMs: clock, pressure: { heel: 90, arch: 0, ball: 0, toe: 0 } });
      day.add({ side: 'left', t: t + 300, deviceMs: clock + 300, pressure: { heel: 0, arch: 0, ball: 0, toe: 0 } });
      const d = i % 2 ? 1400 : 1000;
      clock += d; t += d;
    }
  };
  const steady = createDay(); walk(steady, 500000, 0); walk(steady, 572000, 72000);
  const restarted = createDay(); walk(restarted, 500000, 0); walk(restarted, 0, 72000);
  const want = steady.result().evenness, got = restarted.result().evenness;
  assert.ok(want < 50, `steady evenness ${want}`);
  assert.ok(Math.abs(got - want) <= 2, `after restart ${got}, expected about ${want}`);
});

test('no frames yet leaves measured fields undefined', () => {
  const r = createDay().result();
  assert.equal(r.steps, 0);
  assert.equal(r.leftShare, undefined);
  assert.equal(r.pressure, undefined);
});

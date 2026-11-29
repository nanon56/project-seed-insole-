// @ts-check
// Real insoles over Bluetooth Low Energy, using the browser's Web Bluetooth API.
// Works in Chrome and Edge on Android, Windows, macOS and ChromeOS, on https or localhost.
// iOS Safari has no Web Bluetooth: the phone app needs a native adapter there (see docs/sensor-integration.md).
import { createHub, SIDES } from './contract.js';
import { decodePacket, toFrame, calibrationFrom, DEFAULT_CAL } from './packet.js';

// TODO(firmware): keep in step with the firmware. Defined in docs/firmware-contract.md.
export const SERVICE = '5b85d09b-b6b9-4829-a068-cabcbc2d7b2d';
export const DATA = '5b85d09b-b6b9-4829-a068-cabcbc2d7b2e';
const NAME_PREFIX = { left: 'Seed-L', right: 'Seed-R' };
const CAL_KEY = 'seed-calibration-v1';

/** @returns {import('./contract.js').SensorAdapter} */
export function createWebBluetoothAdapter() {
  const hub = createHub();
  /** @type {Partial<Record<import('./contract.js').Side, any>>} BluetoothDevice per side, kept so reconnecting skips the chooser */
  const devices = {};
  let cal = { left: DEFAULT_CAL, right: DEFAULT_CAL };
  try { cal = { ...cal, ...JSON.parse(localStorage.getItem(CAL_KEY) ?? '{}') }; } catch { /* no saved calibration */ }
  /** @type {null | Record<import('./contract.js').Side, import('./packet.js').Pressures[]>} */
  let recording = null;
  let badPackets = 0;

  function onPacket(side, view) {
    let p;
    try { p = decodePacket(view); } catch (err) {
      if (badPackets++ % 500 === 0) console.warn(`[sensors] dropped ${badPackets} bad packet(s) from ${side}:`, err.message);
      return;
    }
    // TODO: count gaps in p.seq to show signal quality
    recording?.[side].push(p.raw);
    hub.frame(toFrame(side, p, cal[side]));
  }

  async function readInfo(server, side) {
    const info = { battery: null, firmware: null, serial: null };
    const text = (v) => new TextDecoder().decode(v);
    // Standard Bluetooth services; each is optional on the insole
    try {
      const level = await (await server.getPrimaryService('battery_service')).getCharacteristic('battery_level');
      info.battery = (await level.readValue()).getUint8(0);
      level.oncharacteristicvaluechanged = (e) => hub.setStatus(side, { battery: e.target.value.getUint8(0) });
      await level.startNotifications().catch(() => {});
    } catch { /* no battery service */ }
    try {
      const dis = await server.getPrimaryService('device_information');
      info.firmware = text(await (await dis.getCharacteristic('firmware_revision_string')).readValue());
      info.serial = text(await (await dis.getCharacteristic('serial_number_string')).readValue());
    } catch { /* no device information service */ }
    return info;
  }

  return {
    name: 'web-bluetooth',
    needsTap: true,
    get status() { return hub.status; },
    async connect(side) {
      const bt = /** @type {any} */ (navigator).bluetooth;
      if (!bt) throw new Error('This browser has no Web Bluetooth. Use Chrome on Android or a computer, over https or localhost.');
      hub.setStatus(side, { link: 'connecting' });
      try {
        // TODO: use bt.getDevices() to reconnect at launch without the chooser, where the browser supports it
        devices[side] ??= await bt.requestDevice({
          filters: [{ namePrefix: NAME_PREFIX[side] }],
          optionalServices: [SERVICE, 'battery_service', 'device_information'],
        });
        const dev = devices[side];
        dev.ongattserverdisconnected = () => hub.setStatus(side, { link: 'disconnected' });
        const server = await dev.gatt.connect();
        const data = await (await server.getPrimaryService(SERVICE)).getCharacteristic(DATA);
        data.oncharacteristicvaluechanged = (e) => onPacket(side, e.target.value);
        await data.startNotifications();
        hub.setStatus(side, { link: 'connected', ...(await readInfo(server, side)) });
      } catch (err) {
        hub.setStatus(side, { link: 'disconnected' });
        throw err;
      }
    },
    disconnect(side) { devices[side]?.gatt?.disconnect(); },
    onFrame: hub.onFrame,
    onStatus: hub.onStatus,
    startCalibration() {
      recording = { left: [], right: [] };
      return () => {
        const flat = [];
        for (const side of SIDES) {
          if (!recording?.[side].length) continue;
          const r = calibrationFrom(recording[side]);
          cal = { ...cal, [side]: r.cal };
          flat.push(...r.flat.map((k) => `${side} ${k}`));
        }
        recording = null;
        try { localStorage.setItem(CAL_KEY, JSON.stringify(cal)); } catch { /* storage blocked: calibration lasts this session */ }
        return flat;
      };
    },
  };
}

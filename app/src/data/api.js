// The one place screens get movement data from. Swap these functions for real
// BLE / backend calls later; screens only depend on the record shapes in mock.js.
import { makeDay, HISTORY_DAYS, sampleDevice, sampleUser, activities } from './mock.js';

const DAY = 86400000;

/** Daily records, oldest first, ending today (today is partial up to the current hour). */
export async function loadDays(now = new Date()) {
  await new Promise((r) => setTimeout(r, 450)); // simulated sync latency, shows the loading state
  const days = [];
  for (let ago = HISTORY_DAYS - 1; ago >= 0; ago--) {
    const d = new Date(now.getTime() - ago * DAY);
    days.push(makeDay(d, ago, ago === 0 ? now.getHours() + 1 : 24));
  }
  return days;
}

export const getSampleUser = () => structuredClone(sampleUser);
export const getSampleDevice = () => structuredClone(sampleDevice);
export const getActivities = () => activities;

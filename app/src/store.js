// App state. Only the user's own choices are saved (per device); movement data comes from api.js.
import { getSampleUser, getSampleDevice } from './data/api.js';

const KEY = 'seed-insole-prototype-v1';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

const saved = load();

export const state = {
  onboarded: saved.onboarded ?? false,
  user: saved.user ?? getSampleUser(),
  device: saved.device ?? getSampleDevice(),
  completed: saved.completed ?? {},       // { '2026-11-29': ['brisk-walk'] }
  feelings: saved.feelings ?? {},         // { 'brisk-walk': 'Just right' }
  notify: saved.notify ?? { daily: true, plan: true, weekly: true, quiet: true },
  privacy: saved.privacy ?? { research: false, care: false },
  sampleNoteDismissed: saved.sampleNoteDismissed ?? false,
  lastSync: Date.now() - 2 * 60000,
  days: null,                              // loaded on boot
  ui: { sheet: null, sel: {}, range: 'week', weekOffset: 0, onb: 0, session: null, toast: null },
};

let render = () => {};
export const onChange = (fn) => { render = fn; };

export function set(patch) {
  Object.assign(state, typeof patch === 'function' ? patch(state) : patch);
  persist();
  render();
}

export function setUi(patch) { Object.assign(state.ui, patch); render(); }

function persist() {
  const { onboarded, user, device, completed, feelings, notify, privacy, sampleNoteDismissed } = state;
  try { localStorage.setItem(KEY, JSON.stringify({ onboarded, user, device, completed, feelings, notify, privacy, sampleNoteDismissed })); } catch { /* storage blocked: state lives for this visit only */ }
}

export function resetAll() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  Object.assign(state, {
    onboarded: false, user: getSampleUser(), device: getSampleDevice(), completed: {}, feelings: {},
    notify: { daily: true, plan: true, weekly: true, quiet: true }, privacy: { research: false, care: false }, sampleNoteDismissed: false,
  });
  state.ui = { sheet: null, sel: {}, range: 'week', weekOffset: 0, onb: 0, session: null, toast: null };
  location.hash = '';
  render();
}

let toastTimer;
export function toast(text) {
  clearTimeout(toastTimer);
  setUi({ toast: text });
  toastTimer = setTimeout(() => setUi({ toast: null }), 2600);
}

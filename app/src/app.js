import { state, set, setUi, onChange, toast, resetAll } from './store.js';
import { loadDays } from './data/api.js';
import { icon, esc } from './ui.js';
import { activities, todayIso } from './model.js';
import { todayView, loadingView } from './screens/today.js';
import { insightsView, measureSheet } from './screens/insights.js';
import { planView, activitySheet, sessionView } from './screens/plan.js';
import { historyView, daySheet } from './screens/history.js';
import { insolesView, troubleSheet, pairSheet, calibrateSheet } from './screens/insoles.js';
import { profileView, privacySheet, resetSheet } from './screens/profile.js';
import { onboardingView } from './screens/onboarding.js';

const root = document.getElementById('app');
const VIEWS = { today: todayView, insights: insightsView, plan: planView, history: historyView, insoles: insolesView, profile: profileView };
const TABS = [['today', 'Today', 'home'], ['insights', 'Insights', 'insights'], ['plan', 'Plan', 'plan'], ['history', 'History', 'history'], ['insoles', 'Insoles', 'insole']];
const SHEETS = {
  activity: (s) => activitySheet(s.id), measure: measureSheet, day: (s) => daySheet(s.id), trouble: troubleSheet,
  pair: pairSheet, calibrate: calibrateSheet, privacy: privacySheet, reset: resetSheet,
};

const route = () => (VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'today');

const tabbar = (r) => `<div class="tabbar"><nav aria-label="Main">${TABS.map(([id, label, ic]) =>
  `<a href="#${id}" ${r === id ? 'aria-current="page"' : ''}><span class="ti">${icon(ic, 22)}</span>${label}</a>`).join('')}</nav></div>`;

function view() {
  const toastHtml = state.ui.toast ? `<div class="toast" role="status">${icon('check', 18)}${esc(state.ui.toast)}</div>` : '';
  if (!state.onboarded) return `<div class="app">${onboardingView()}</div>${toastHtml}`;
  if (!state.days) return `<div class="app">${loadingView()}</div>${tabbar(route())}`;
  const r = route(), s = state.ui.sheet;
  return `<div class="app">${VIEWS[r]()}</div>${tabbar(r)}${s ? SHEETS[s.type](s) : ''}${state.ui.session ? sessionView() : ''}${toastHtml}`;
}

// Re-render everything on each change, keeping keyboard focus on the same control.
let lastAnim = '';
function render() {
  const a = document.activeElement;
  const key = a && a !== document.body ? focusKey(a) : null;
  // Play the open animation only when a sheet, overlay or toast first appears, not on every update.
  const s = state.ui.sheet, anim = `${s ? s.type + (s.id || '') : ''}|${state.ui.session?.id || ''}|${state.ui.toast || ''}`;
  root.classList.toggle('settled', anim === lastAnim);
  lastAnim = anim;
  root.innerHTML = view();
  document.body.style.overflow = state.ui.sheet || state.ui.session || !state.onboarded ? 'hidden' : '';
  if (key) root.querySelector(key)?.focus();
}
function focusKey(el) {
  if (el.id) return `#${CSS.escape(el.id)}`;
  const attrs = ['action', 'go', 'id', 'value', 'i', 'chart'].filter((k) => el.dataset[k] != null).map((k) => `[data-${k}="${CSS.escape(el.dataset[k])}"]`).join('');
  return attrs || (el.getAttribute('href') ? `[href="${el.getAttribute('href')}"]` : null);
}
onChange(render);

/* ---------- Actions ---------- */

const later = (ms, fn) => setTimeout(fn, ms);
const markDone = (id) => {
  const t = todayIso(), list = state.completed[t] || [];
  if (!list.includes(id)) set({ completed: { ...state.completed, [t]: [...list, id] } });
};
const openSheet = (type, extra = {}) => setUi({ sheet: { type, ...extra } });

function startCalibration(onDone) {
  setUi({ pair: 'calibrating', calCount: 5 });
  const t = setInterval(() => {
    if (state.ui.calCount <= 1) { clearInterval(t); setUi({ pair: 'done' }); onDone?.(); return; }
    setUi({ calCount: state.ui.calCount - 1 });
  }, 1000);
}

const ACTIONS = {
  'dismiss-note': () => set({ sampleNoteDismissed: true }),
  'close-sheet': () => setUi({ sheet: null, pair: null }),
  'open-measure': () => openSheet('measure'),
  'open-activity': (d) => openSheet('activity', { id: d.id }),
  'open-day': (d) => openSheet('day', { id: d.id }),
  'open-privacy': () => openSheet('privacy'),
  'ask-reset': () => openSheet('reset'),
  reset: () => resetAll(),
  range: (d) => setUi({ range: d.value, sel: {} }),
  bar: (d) => setUi({ sel: { ...state.ui.sel, [d.chart]: Number(d.i) } }),
  week: (d) => setUi({ weekOffset: Math.min(0, state.ui.weekOffset + Number(d.value)), sel: {} }),
  'week-reset': () => setUi({ weekOffset: 0, sel: {} }),

  start: (d) => setUi({ sheet: null, session: { id: d.id, step: 0, elapsed: 0, paused: false, finished: false, liveSteps: 0 } }),
  pause: () => setUi({ session: { ...state.ui.session, paused: !state.ui.session.paused } }),
  'next-step': () => setUi({ session: { ...state.ui.session, step: state.ui.session.step + 1 } }),
  finish: () => { markDone(state.ui.session.id); setUi({ session: { ...state.ui.session, finished: true } }); },
  'end-session': () => { setUi({ session: null }); toast('Activity ended. Nothing was saved.'); },
  'close-session': () => setUi({ session: null }),
  complete: (d) => { markDone(d.id); setUi({ sheet: null }); toast(`${activities.find((a) => a.id === d.id).title} marked as done`); },
  undo: (d) => { const t = todayIso(); set({ completed: { ...state.completed, [t]: (state.completed[t] || []).filter((x) => x !== d.id) } }); },
  feel: (d) => set({ feelings: { ...state.feelings, [d.id]: d.value } }),

  goal: (d) => {
    const lim = d.id === 'stepGoal' ? [3000, 15000] : [5, 60];
    const v = Math.max(lim[0], Math.min(lim[1], state.user[d.id] + Number(d.value)));
    set({ user: { ...state.user, [d.id]: v } });
  },
  pref: (d) => { const p = state.user.prefs; set({ user: { ...state.user, prefs: p.includes(d.value) ? p.filter((x) => x !== d.value) : [...p, d.value] } }); },
  theme: (d) => { document.documentElement.dataset.theme = d.value; render(); },

  sync: () => { setUi({ syncing: true }); later(1500, () => { state.lastSync = Date.now(); setUi({ syncing: false }); toast('Synced just now'); }); },
  simulate: (d) => {
    const L = { ...state.device.left, status: 'connected', battery: d.value === 'low' ? 12 : 76 };
    const R = { ...state.device.right, status: d.value === 'off' ? 'disconnected' : 'connected', battery: 71 };
    set({ device: { ...state.device, left: L, right: R } });
  },
  'open-troubleshoot': () => setUi({ sheet: { type: 'trouble' }, trouble: { phase: 'idle', attempt: 0, checks: {} } }),
  reconnect: () => {
    const t = state.ui.trouble;
    setUi({ trouble: { ...t, phase: 'searching' } });
    later(2000, () => {
      const allChecked = ['bt', 'charge', 'wake', 'near'].every((k) => t.checks[k]);
      if (!allChecked && t.attempt === 0) { setUi({ trouble: { ...t, phase: 'failed', attempt: 1 } }); return; }
      state.lastSync = Date.now();
      set({ device: { ...state.device, left: { ...state.device.left, status: 'connected' }, right: { ...state.device.right, status: 'connected' } } });
      setUi({ trouble: { ...t, phase: 'ok' } });
    });
  },
  'open-pair': () => setUi({ sheet: { type: 'pair' }, pair: 'intro' }),
  'open-calibrate': () => { openSheet('calibrate'); startCalibration(); },
  pair: (d) => {
    if (d.value === 'searching') { setUi({ pair: 'searching' }); later(2200, () => setUi({ pair: 'found' })); }
    if (d.value === 'calibrating') startCalibration();
  },

  'onb-next': () => setUi({ onb: state.ui.onb + 1, pair: state.ui.onb === 4 ? null : state.ui.pair, onbErr: false }),
  'onb-back': () => setUi({ onb: Math.max(0, state.ui.onb - 1), pair: null }),
  'onb-goal': (d) => set({ user: { ...state.user, stepGoal: Number(d.value) } }),
  'onb-skip': () => { set({ onboarded: true }); location.hash = 'today'; },
  'onb-finish': () => { set({ onboarded: true }); location.hash = 'today'; },
};

root.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action],[data-go]');
  if (!el || el.disabled) return;
  const d = el.dataset;
  if (d.action) ACTIONS[d.action]?.(d);
  if (d.go) { setUi({ sheet: null }); location.hash = d.go; }
});

root.addEventListener('change', (e) => {
  const el = e.target, d = el.dataset;
  if (d.toggle) {
    const map = { 'n-daily': ['notify', 'daily'], 'n-plan': ['notify', 'plan'], 'n-weekly': ['notify', 'weekly'], 'n-quiet': ['notify', 'quiet'], 'p-research': ['privacy', 'research'] };
    if (d.toggle === 'autosync') return set({ device: { ...state.device, autosync: el.checked } });
    const [group, key] = map[d.toggle];
    set({ [group]: { ...state[group], [key]: el.checked } });
    toast(`${el.closest('label').querySelector('.grow > span').textContent} ${el.checked ? 'on' : 'off'}`);
  }
  if (d.check) setUi({ trouble: { ...state.ui.trouble, checks: { ...state.ui.trouble.checks, [d.check]: el.checked } } });
  if (d.field === 'name') {
    const v = el.value.trim();
    if (v) { set({ user: { ...state.user, name: v } }); toast('Name saved'); } else render();
  }
});

root.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const name = String(f.get('name') || '').trim();
  if (!name) return setUi({ onbErr: true });
  const h = parseInt(f.get('heightCm'), 10);
  set({ user: { ...state.user, name, birthYear: Number(f.get('birthYear')) || null, heightCm: h >= 100 && h <= 230 ? h : null } });
  setUi({ onb: 3, onbErr: false });
});

document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.ui.sheet) setUi({ sheet: null, pair: null }); });

window.addEventListener('hashchange', () => { setUi({ sheet: null, sel: {} }); window.scrollTo(0, 0); });

// Activity timer. Updates the numbers in place so buttons are never swapped out mid-tap.
setInterval(() => {
  const s = state.ui.session;
  if (!s || s.paused || s.finished) return;
  const a = activities.find((x) => x.id === s.id);
  s.elapsed += 1;
  s.liveSteps = a.tracksSteps ? Math.round(s.elapsed * 1.72) : 0;
  if (s.elapsed >= a.minutes * 60) { markDone(a.id); setUi({ session: { ...s, finished: true } }); return; }
  const left = a.minutes * 60 - s.elapsed;
  const timer = root.querySelector('[role=timer]'), steps = root.querySelector('[data-live-steps]');
  if (timer) timer.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  if (steps) steps.textContent = s.liveSteps.toLocaleString('en-US');
}, 1000);

render();
loadDays().then((days) => set({ days })).catch(() => {
  root.innerHTML = `<main class="screen"><div class="banner bad" role="alert"><span class="ic">${icon('alert')}</span><div class="grow"><b>Couldn’t load your movement data</b><span>Check your internet connection, then try again.</span><button class="btn" onclick="location.reload()">Try again</button></div></div></main>`;
});

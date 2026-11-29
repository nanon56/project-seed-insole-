import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useState } from 'react';
import { days, todayExtra, defaultProfile, activities, walkingChange, TODAY } from './data/mock.js';
import { movementScore } from './data/score.js';
import th from './i18n/th.js';
import { sensors, simulated, useInsoles, useSensorDay } from './sensors/index.js';

const KEY = 'seed-prototype-v1';

const initial = {
  lang: 'en',
  theme: 'light', // dark only when chosen in Me > Appearance
  onboarded: false,
  profile: defaultProfile,
  done: [], // activity ids finished today
  added: [], // activity ids the user added to today's plan
  prefs: { weekly: true, connection: true, reminders: false, morning: false },
  privacy: { reports: true, research: false, family: false },
  // Prototype controls to show each state of the app
  demo: { right: 'connected', firstDay: false, syncError: false, change: true },
  // Answer to "how does your leg feel?" after a walking change: null, 'fine', 'sore' or 'pain'
  feel: null,
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    // Older saves may hold 'system'; anything but an explicit dark choice opens light
    return saved ? { ...initial, ...saved, demo: { ...initial.demo, ...saved.demo }, theme: saved.theme === 'dark' ? 'dark' : 'light' } : initial;
  } catch {
    return initial;
  }
}

function reducer(state, a) {
  switch (a.type) {
    case 'set': return { ...state, ...a.value };
    case 'profile': return { ...state, profile: { ...state.profile, ...a.value } };
    case 'prefs': return { ...state, prefs: { ...state.prefs, ...a.value } };
    case 'privacy': return { ...state, privacy: { ...state.privacy, ...a.value } };
    case 'demo': return { ...state, demo: { ...state.demo, ...a.value } };
    case 'done': return state.done.includes(a.id) ? state : { ...state, done: [...state.done, a.id] };
    case 'add': return state.added.includes(a.id) ? state : { ...state, added: [...state.added, a.id] };
    case 'reset': return { ...initial, lang: state.lang, theme: state.theme };
    default: return state;
  }
}

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  const [nav, setNav] = useState({ tab: 'today', stack: [] });
  const [toast, setToast] = useState(null);
  const insoles = useInsoles();
  const sensorDay = useSensorDay();

  // Prototype controls drive the simulated right insole; before paint, so a saved state never flickers
  useLayoutEffect(() => { if (simulated) sensors.simulate(state.demo.right); }, [state.demo.right]);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked: state lives in memory */ }
    const root = document.documentElement;
    root.lang = state.lang;
    root.dataset.theme = state.theme;
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  const value = useMemo(() => {
    const goals = { steps: state.profile.stepGoal, activeMin: state.profile.activeGoal };
    const both = insoles.left.link === 'connected' && insoles.right.link === 'connected';
    // TODO(sensors): detect a walking change from real data (today vs the usual week); demo only for now
    const change = simulated && state.demo.change && !state.demo.firstDay ? walkingChange : null;
    // Plan on hold while a changed walk comes with a sore or painful leg
    const onHold = !!change && (state.feel === 'sore' || state.feel === 'pain');
    // Today = the synced day plus what finished activities added
    // Real insoles overwrite the measured fields they have data for; history and posture stay sample data until a sync service exists
    const measured = Object.fromEntries(Object.entries(sensorDay ?? {}).filter(([, v]) => v !== undefined));
    const base = { ...days[days.length - 1], ...measured };
    // With real insoles, finished activities are already in the measured steps
    const extra = (sensorDay ? [] : state.done).reduce((acc, id) => {
      const e = activities.find((x) => x.id === id).effect;
      return { steps: acc.steps + e.steps, activeMin: acc.activeMin + e.activeMin };
    }, { steps: 0, activeMin: 0 });
    const today = {
      ...todayExtra, ...base, ...change?.after,
      steps: base.steps + extra.steps,
      activeMin: base.activeMin + extra.activeMin,
      walkMin: base.walkMin + Math.round(extra.steps / 112),
      leftShare: both ? (change?.after.leftShare ?? base.leftShare) : null,
    };
    const history = days.slice(0, -1).concat(today).map((d) => ({ ...d, score: movementScore(d, goals) }));

    const t = (text, vars) => {
      // QA aid: collects untranslated strings in window.__missing
      if (state.lang === 'th' && th[text] == null) (window.__missing ??= new Set()).add(text);
      let s = state.lang === 'th' ? th[text] ?? text : text;
      if (vars) for (const k in vars) s = s.replaceAll(`{${k}}`, vars[k]);
      return s;
    };
    const l = (obj) => (obj ? obj[state.lang] ?? obj.en : '');
    const num = (n) => Math.round(n).toLocaleString('en-US');

    const go = (name, params = {}) => setNav((n) => ({ ...n, stack: [...n.stack, { name, params }] }));
    const back = () => setNav((n) => ({ ...n, stack: n.stack.slice(0, -1) }));
    const tab = (name) => setNav({ tab: name, stack: [] });
    const replace = (name, params = {}) => setNav((n) => ({ ...n, stack: [...n.stack.slice(0, -1), { name, params }] }));
    // Every pairing and reconnect goes through here, so a reconnected right insole also resets Prototype controls
    const connect = (side) => sensors.connect(side).then(() => { if (simulated && side === 'right') dispatch({ type: 'demo', value: { right: 'connected' } }); });

    return {
      state, dispatch, goals, insoles, both, today, history, change, onHold, score: history[history.length - 1].score,
      t, l, num, nav, go, back, tab, replace, toast, notify: setToast, todayDate: TODAY, connect,
    };
  }, [state, nav, toast, insoles, sensorDay]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);

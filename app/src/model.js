// Derived values shared by several screens.
import { state } from './store.js';
import { getActivities } from './data/api.js';
import { withCompleted, summarize, weekOf, between, addDays } from './lib/summary.js';

export const activities = getActivities();

/** All days with the user's completed activities folded in. */
export const days = () => state.days.map((d) => withCompleted(d, state.completed[d.date], activities));
export const todayIso = () => state.days[state.days.length - 1].date;
export const today = () => days()[days().length - 1];

export function weekSummary(offset = 0) {
  const w = weekOf(todayIso(), offset);
  const list = between(days(), w.start, w.end);
  return { ...w, list, s: summarize(list, state.user.stepGoal) };
}

/** Last 7 days vs the 7 days before, used for insights and recommendation reasons. */
export function rolling(n = 7) {
  const all = days(), t = todayIso();
  const cur = between(all, addDays(t, -(n - 1)), t);
  const prev = between(all, addDays(t, -(2 * n - 1)), addDays(t, -n));
  return { cur, prev, s: summarize(cur, state.user.stepGoal), p: summarize(prev, state.user.stepGoal) };
}

export function deviceHealth() {
  const { left, right } = state.device;
  const sides = [['Left', left], ['Right', right]];
  const off = sides.filter(([, d]) => d.status === 'disconnected');
  const low = sides.filter(([, d]) => d.status !== 'disconnected' && d.battery <= 15);
  if (off.length) return { kind: 'bad', short: off.length === 2 ? 'Insoles not connected' : `${off[0][0]} insole not connected`, off, low };
  if (low.length) return { kind: 'warn', short: `${low[0][0]} insole battery low`, off, low };
  return { kind: 'good', short: 'Both insoles connected', off, low };
}

export const doneToday = (id) => (state.completed[todayIso()] || []).includes(id);

export function reasonCtx() {
  const r = rolling();
  return { avgSteps: Math.round(r.s.avg).toLocaleString('en-US'), goal: state.user.stepGoal.toLocaleString('en-US'), leftShare: r.s.leftShare?.toFixed(0) };
}

/** Today's suggested activities: 3 picks, chosen from this week's data. */
export function todaysPlan() {
  const r = rolling();
  const picks = [];
  picks.push(r.s.avg < state.user.stepGoal ? 'brisk-walk' : 'afternoon');
  picks.push(Math.abs(50 - (r.s.leftShare ?? 50)) > 1.5 ? 'heel-toe' : 'ankle');
  picks.push('sit-stand');
  return picks.map((id) => activities.find((a) => a.id === id));
}

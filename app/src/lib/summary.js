// Pure helpers: turn daily records into the numbers and words the screens show.

export const fmt = (n) => (n == null ? '–' : Math.round(n).toLocaleString('en-US'));
export const parseIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (s, n) => { const d = parseIso(s); d.setDate(d.getDate() + n); return isoOf(d); };

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const dow = (s) => DOW[parseIso(s).getDay()];
export const dayLabel = (s) => { const d = parseIso(s); return `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`; };
export const shortDate = (s) => { const d = parseIso(s); return `${d.getDate()} ${MON[d.getMonth()]}`; };
export const longDate = (s) => { const d = parseIso(s); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };

/** Monday-to-Sunday week containing `today`, shifted by `offset` weeks. */
export function weekOf(today, offset = 0) {
  const d = parseIso(today);
  const monday = addDays(today, -((d.getDay() + 6) % 7) + offset * 7);
  return { start: monday, end: addDays(monday, 6) };
}

export const between = (days, start, end) => days.filter((d) => d.date >= start && d.date <= end);

/** Adds the steps and brisk minutes from activities the user marked as done. */
export function withCompleted(day, doneIds = [], activities = []) {
  if (!doneIds.length) return day;
  const extra = activities.filter((a) => doneIds.includes(a.id));
  const steps = day.steps + extra.reduce((s, a) => s + a.addsSteps, 0);
  return {
    ...day,
    steps,
    walkingMin: day.walkingMin + extra.reduce((s, a) => s + (a.addsSteps ? a.minutes : 0), 0),
    briskMin: day.briskMin + extra.reduce((s, a) => s + a.addsBrisk, 0),
    cadence: day.cadence ?? (steps ? 100 : null),
  };
}

const mean = (xs) => { const v = xs.filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

export function summarize(days, goal) {
  const walked = days.filter((d) => d.steps > 0);
  const total = days.reduce((s, d) => s + d.steps, 0);
  return {
    days: days.length,
    activeDays: walked.length,
    total,
    avg: walked.length ? total / walked.length : 0,
    walkingMin: days.reduce((s, d) => s + d.walkingMin, 0),
    briskMin: days.reduce((s, d) => s + d.briskMin, 0),
    goalDays: days.filter((d) => d.steps >= goal).length,
    cadence: mean(days.map((d) => d.cadence)),
    leftShare: mean(days.map((d) => d.leftShare)),
    stepTimingCv: mean(days.map((d) => d.stepTimingCv)),
  };
}

/** Percent change from `before` to `now`, or null when there is nothing to compare. */
export const change = (now, before) => (before ? Math.round(((now - before) / before) * 100) : null);

/** Plain-words description of a change, so meaning never relies on color or arrows alone. */
export function changeWords(pct, noun = '') {
  if (pct == null) return 'No earlier data to compare';
  if (Math.abs(pct) < 3) return `About the same as ${noun.replace(/^ on /, '') || 'before'}`;
  return `${pct > 0 ? 'Up' : 'Down'} ${Math.abs(pct)}%${noun}`;
}

// EXPERIMENTAL: thresholds are placeholders until validated against lab gait data.
export function timingWords(cv) {
  if (cv == null) return '–';
  if (cv < 3) return 'Very even';
  if (cv < 4.5) return 'Even';
  return 'Varied';
}

export function balanceWords(leftShare) {
  if (leftShare == null) return '–';
  const diff = Math.abs(50 - leftShare);
  if (diff <= 2) return 'Evenly shared';
  return `A little more on your ${leftShare < 50 ? 'right' : 'left'}`;
}

export function greeting(hour) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

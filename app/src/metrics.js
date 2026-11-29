import { WEEKDAY_1 } from './content.js';

// Each metric reads today's synced day and the 28-day history. Text is English source for t().
const last7 = (history, key) => history.slice(-7).map((d, i) => ({ value: d[key] ?? 0, label: WEEKDAY_1[i] }));
const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
const weekAvg = (history, key, w) => avg(history.slice(w * 7, w * 7 + 7).map((d) => d[key]));

export const METRICS = [
  {
    id: 'steps', title: 'Steps', tag: 'measured', unit: 'steps', icon: 'walking',
    ring: (d, g) => [d.steps, g.steps],
    short: (d, h, g) => (d.steps >= g.steps ? 'Goal reached' : 'On the way'),
    value: (d) => d.steps,
    verdict: (d, h, g) => (d.steps >= g.steps ? 'Goal reached today' : 'On your way to today’s goal'),
    meaning: 'Steps are counted by the motion sensor in each insole, so they only count while you wear the shoes.',
    chart: (h, g) => ({ type: 'bar', data: last7(h, 'steps'), goal: g.steps }),
    helps: 'brisk-walk',
  },
  {
    id: 'walkTime', title: 'Walking time', tag: 'measured', unit: 'min', icon: 'history',
    ring: (d, g, h) => [d.walkMin, weekAvg(h, 'walkMin', 2)], // full ring = a usual day last week
    short: (d, h) => (d.walkMin >= weekAvg(h, 'walkMin', 2) ? 'More than usual' : 'Less than usual'),
    value: (d) => d.walkMin,
    verdict: (d, h) => (d.walkMin >= weekAvg(h, 'walkMin', 2) ? 'More than your usual day last week' : 'A little less than your usual day'),
    meaning: 'Time spent walking for at least one minute at a time. Short shuffles around the house are left out.',
    chart: (h) => ({ type: 'bar', data: last7(h, 'walkMin') }),
    helps: 'park-walk',
  },
  {
    id: 'rhythm', title: 'Walking rhythm', tag: 'measured', unit: 'steps / min', icon: 'activity',
    // About 100 steps a minute is a brisk walking pace
    ring: (d) => [d.rhythm, 100],
    short: (d) => (d.rhythm >= 100 ? 'Brisk pace' : 'Easy pace'),
    value: (d) => d.rhythm,
    verdict: () => 'Steady, slightly quicker than last month',
    meaning: 'How many steps you take each minute while walking. A steady rhythm that holds through long walks shows good stamina.',
    chart: (h) => ({ type: 'line', data: last7(h, 'rhythm'), min: 80, max: 120 }),
    helps: 'brisk-walk',
  },
  {
    id: 'balance', title: 'Left–right balance', tag: 'measured', unit: '%', icon: 'balance', needsBoth: true,
    ring: (d) => [d.leftShare, 100],
    short: (d) => (Math.abs(d.leftShare - 50) <= 3 ? 'Even' : d.leftShare > 50 ? 'More on left' : 'More on right'),
    value: (d) => d.leftShare,
    verdict: (d) => (Math.abs(d.leftShare - 50) <= 3 ? 'Even' : 'Leaning to one side'),
    meaning: 'The share of your weight carried by each foot while walking. Most people sit between 47% and 53% on each side.',
    chart: (h) => ({ type: 'line', data: last7(h, 'leftShare'), min: 40, max: 60, band: [47, 53] }),
    helps: 'single-leg',
  },
  {
    id: 'pressure', title: 'Foot pressure', tag: 'measured', icon: 'insole', needsBoth: true,
    short: () => 'Heel first',
    verdict: () => 'You land on your heel and push off from the ball of your foot',
    meaning: 'Each insole measures pressure at four points: heel, outer arch, ball and toe. The numbers show each point’s share of an average step.',
    helps: 'calf-raise',
  },
  {
    id: 'posture', title: 'Foot posture', tag: 'estimated', unit: '/ 100', icon: 'target',
    ring: (d) => [d.posture, 100],
    short: (d) => (d.posture >= 75 ? 'Level' : 'Leans outward'),
    value: (d) => d.posture,
    verdict: () => 'Right foot leans slightly to its outer edge',
    meaning: 'Estimated from how your weight moves across the four pressure points. 100 means both feet land level, from heel to toe and edge to edge.',
    chart: (h) => ({ type: 'line', data: last7(h, 'posture'), min: 40, max: 100 }),
    helps: 'ankle-arch',
    doctor: 'This pattern has lasted three weeks. If you have foot, knee or hip discomfort, it may be worth mentioning at your next check-up.',
  },
  {
    id: 'evenness', title: 'Step evenness', tag: 'estimated', unit: '/ 100', icon: 'sync',
    ring: (d) => [d.evenness, 100],
    short: (d) => (d.evenness >= 75 ? 'Steady' : 'Less even'),
    value: (d) => d.evenness,
    verdict: () => 'Your afternoon walk was your steadiest this week',
    meaning: 'Estimated from the timing between your steps. Higher means each step takes about the same time as the last.',
    chart: (h) => ({ type: 'line', data: last7(h, 'evenness'), min: 50, max: 100 }),
    helps: 'heel-toe',
  },
  {
    id: 'distance', title: 'Distance', tag: 'experimental', unit: 'km', icon: 'target',
    ring: (d, g) => [d.steps, g.steps],
    short: () => 'Estimate',
    value: (d) => Math.round(d.steps * d.strideM / 100) / 10,
    verdict: () => 'An estimate from your steps and stride, without GPS',
    meaning: 'The insoles have no GPS, so distance is worked out from your step count and an estimated stride length. It can be off by 10% or more.',
    chart: (h) => ({ type: 'bar', data: h.slice(-7).map((d, i) => ({ value: Math.round(d.steps * 0.68 / 100) / 10, label: WEEKDAY_1[i] })) }),
    helps: 'park-walk',
  },
];

export const metric = (id) => METRICS.find((m) => m.id === id);

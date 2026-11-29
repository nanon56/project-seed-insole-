// Sample movement records for the prototype. Shapes match what the insole firmware
// can produce (4 pressure sensors + 1 motion sensor per insole, ESP32), so real data
// can replace this file through api.js without touching the screens.

export const HISTORY_DAYS = 56; // 8 weeks of sample history

// Deterministic pseudo-random number per (date, salt) so the demo looks the same on every load.
function rand(key) {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Typical walking per hour for this user (morning walk, errands, evening stroll).
const HOUR_SHAPE = [0, 0, 0, 0, 0, 0, 0.05, 0.16, 0.12, 0.08, 0.07, 0.06, 0.05, 0.03, 0.03, 0.04, 0.05, 0.09, 0.08, 0.04, 0.02, 0.01, 0, 0];

/** One day of insole data. `upToHour` cuts the day short (used for today). */
export function makeDay(date, daysAgo, upToHour = 24) {
  const k = iso(date);
  const dow = date.getDay();
  const trend = (HISTORY_DAYS - daysAgo) * 14;          // slow improvement over 8 weeks
  const weekend = dow === 0 || dow === 6 ? 900 : 0;      // golf / longer walks at weekends
  const fullSteps = Math.round(4900 + trend + weekend + rand(k + 's') * 1900);
  const hourly = HOUR_SHAPE.map((w, h) => (h < upToHour ? Math.round(fullSteps * w * (0.8 + rand(k + h) * 0.4)) : 0));
  const steps = hourly.reduce((a, b) => a + b, 0);
  const cadence = Math.round(97 + rand(k + 'c') * 9 + trend / 400);     // steps per minute while walking
  const walkingMin = Math.round(steps / cadence);
  const briskMin = Math.round(walkingMin * (0.25 + rand(k + 'b') * 0.2));
  const leftShare = Math.round((47 + rand(k + 'l') * 3.4) * 10) / 10;   // % of load on the left foot
  const zones = (s) => {
    const heel = 31 + Math.round(rand(k + s + 'h') * 6);
    const outer = 12 + Math.round(rand(k + s + 'o') * 4);
    const toe = 11 + Math.round(rand(k + s + 't') * 4);
    return { heel, outer, ball: 100 - heel - outer - toe, toe };
  };
  return {
    date: k,
    steps,
    hourly,
    walkingMin,
    briskMin,
    cadence: steps ? cadence : null,
    bouts: steps ? Math.max(1, Math.round(steps / 900)) : 0,
    leftShare: steps ? leftShare : null,
    pressure: { left: zones('L'), right: zones('R') },     // % of foot load per sensor zone
    stepTimingCv: steps ? Math.round((2.4 + rand(k + 'v') * 2.2) * 10) / 10 : null, // EXPERIMENTAL
  };
}

export const sampleUser = {
  name: 'Pat',
  birthYear: 1960,
  heightCm: 168,
  prefs: ['Walking', 'Golf', 'Yoga'],
  stepGoal: 7000,
  briskGoal: 20,
  shoeSize: 'EU 41',
  membership: { plan: 'Seed Membership', status: 'Active', since: '2026-10-04', renews: '2027-10-04' },
};

export const sampleDevice = {
  left:  { status: 'connected', battery: 76, firmware: '0.4.2', serial: 'SD-L-20931' },
  right: { status: 'connected', battery: 71, firmware: '0.4.2', serial: 'SD-R-20932' },
};

export const activities = [
  {
    id: 'brisk-walk', title: 'Brisk walk', kind: 'Walking', minutes: 15, intensity: 'Moderate',
    intensityHint: 'You can talk, but not sing.', addsSteps: 1550, addsBrisk: 10, tracksSteps: true,
    why: (ctx) => `Your daily steps averaged ${ctx.avgSteps} this week. One brisk 15-minute walk covers most of the gap to your ${ctx.goal} goal.`,
    steps: ['Walk at an easy pace for 3 minutes to warm up.', 'Speed up to a brisk pace for 10 minutes. Aim for about 100 steps a minute.', 'Slow down for the last 2 minutes and finish with relaxed breathing.'],
  },
  {
    id: 'heel-toe', title: 'Heel-to-toe balance walk', kind: 'Balance', minutes: 5, intensity: 'Light',
    intensityHint: 'Slow and controlled. Stay near a wall or counter.', addsSteps: 120, addsBrisk: 0,
    why: (ctx) => `Your left foot carried ${ctx.leftShare}% of your weight this week. Balance practice helps both sides share the work.`,
    steps: ['Stand next to a wall or kitchen counter you can touch for support.', 'Walk 10 steps, placing your heel right in front of the other foot’s toes.', 'Turn around slowly and repeat. Do 5 lengths in total.'],
  },
  {
    id: 'sit-stand', title: 'Sit-to-stand', kind: 'Strength', minutes: 6, intensity: 'Moderate',
    intensityHint: 'Your legs should feel worked by the last few.', addsSteps: 0, addsBrisk: 6,
    why: () => 'Strong thigh muscles make stairs and getting up from low seats easier. Your walking rhythm is steady, so today is a good day to add strength.',
    steps: ['Sit near the front of a sturdy chair without wheels, feet flat.', 'Cross your arms, lean forward slightly and stand up fully.', 'Sit back down slowly. Do 10, rest for 1 minute, then do 10 more.'],
  },
  {
    id: 'ankle', title: 'Calf raises and ankle circles', kind: 'Mobility', minutes: 5, intensity: 'Light',
    intensityHint: 'Gentle. No strain.', addsSteps: 0, addsBrisk: 0,
    why: () => 'Most of your pressure moves from heel to the ball of your foot as you walk. Flexible ankles keep that roll smooth.',
    steps: ['Hold the back of a chair. Rise onto your toes, then lower slowly. Repeat 12 times.', 'Sit down. Lift one foot and draw 10 slow circles each way.', 'Switch feet and repeat.'],
  },
  {
    id: 'afternoon', title: 'Afternoon step break', kind: 'Walking', minutes: 10, intensity: 'Light',
    intensityHint: 'An easy, comfortable pace.', addsSteps: 1000, addsBrisk: 0, tracksSteps: true,
    why: () => 'Your mornings are active, but you take few steps between 1 pm and 4 pm. A short walk after lunch spreads your movement through the day.',
    steps: ['Pick a short loop: around the garden, the building or a nearby shop.', 'Walk at a comfortable pace for 10 minutes.', 'Finish with a glass of water.'],
  },
];

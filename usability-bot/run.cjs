// Simulated usability run: 25 bot personas do tasks T1–T5 of the test plan on the real prototype.
// Every tap is a real click in the app. Wrong taps come from an information-scent model:
// buttons whose words match the task pull the bot, so misleading labels cause real detours.
// Times are modelled from each persona's reading speed and tap speed, not wall-clock time.
// This is a pre-test for the design, not feedback from people. See README.md.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const URL = process.env.APP_URL || 'http://localhost:5179/';
const N = Number(process.env.TESTERS || 25);
const OUT = path.join(__dirname, 'out');
const KEY = 'seed-prototype-v1';
const VIEW = { width: 390, height: 844 };
const FOLD = VIEW.height - 96; // tab bar covers the bottom

// Seeded so a rerun gives the same table
// mulberry32: neighbouring seeds give unrelated streams (a plain LCG made every persona the same age)
const rand = (seed) => () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
const pick = (r, a) => a[Math.floor(r() * a.length)];
const between = (r, lo, hi) => lo + r() * (hi - lo);

// Target group from the test plan: Thai adults aged 60–70 in the green zone, independent,
// active at least once a week, and daily smartphone users (many with a smartwatch or mobile banking)
const SPORTS = [ // [weekly activity, onboarding interest chips it maps to]
  ['Brisk walking', ['walking']], ['Golf', ['golf', 'walking']], ['Swimming', ['swimming']], ['Yoga', ['yoga']],
  ['Badminton', ['gym']], ['Tennis', ['gym']], ['Basketball', ['gym']], ['Cycling', ['gym']], ['Ballroom dancing', ['dancing']], ['Tai chi', ['yoga']],
];
const NAMES = { M: ['Somchai', 'Prasert', 'Anan', 'Kittisak', 'Wichai', 'Surachai', 'Boonmee'], F: ['Malee', 'Wanida', 'Suda', 'Pornthip', 'Ratana', 'Siriporn', 'Nittaya'] };

function persona(i) {
  const r = rand(1000 + i);
  const age = 60 + Math.floor(r() * 11);
  const gender = i % 2 ? 'F' : 'M';
  const [sport, chips] = pick(r, SPORTS);
  const os = r() < 0.55 ? 'iPhone' : 'Android';
  const extra = pick(r, ['smartwatch', 'smartwatch', 'mobile banking', 'mobile banking', 'fitness app', '']);
  return {
    id: `B${String(i + 1).padStart(2, '0')}`,
    age, gender, sport,
    times: 1 + Math.floor(r() * 5), // times a week
    phone: `${os}, daily${extra ? ` + ${extra}` : ''}`,
    name: pick(r, NAMES[gender]),
    born: 2026 - age,
    interests: chips,
    tech: between(r, extra ? 0.7 : 0.6, 0.95), // how well they read a screen before tapping: comfortable with phones
    wpm: between(r, 150, 220), // reading speed for this age group
    tap: between(r, 1.0, 1.8), // seconds per tap, including finding it with the eye
    typo: r() < 0.15, // types the birth year wrongly once
    r,
  };
}

// Words that pull a tester towards a button, per task
const TASKS = [
  {
    id: 'T1', name: 'Pair', ask: 'Pair both insoles and finish the calibration walk.',
    words: ['set up', 'insole', 'pair', 'calibrat', 'walk', 'continue', 'start'],
    start: 'fresh',
    steps: [
      { label: 'Set up my insoles', find: (p) => p.getByRole('button', { name: 'Set up my insoles' }) },
      { label: 'Continue (intro)', find: (p) => p.getByRole('button', { name: 'Continue' }) },
      { label: 'Fill profile', form: true, find: (p) => p.getByRole('button', { name: 'Continue' }) },
      { label: 'Pick interests', chips: true, find: (p) => p.getByRole('button', { name: 'Continue' }) },
      { label: 'Continue (privacy)', find: (p) => p.getByRole('button', { name: 'Continue' }) },
      { label: 'Continue (paired)', waitEnabled: true, find: (p) => p.getByRole('button', { name: 'Continue' }) },
      { label: 'Start walking', find: (p) => p.getByRole('button', { name: 'Start walking' }) },
      { label: 'Continue (calibrated)', walk: true, find: (p) => p.getByRole('button', { name: 'Continue' }) },
    ],
    done: async (p) => (await p.locator('h1').innerText()).startsWith('You’re set'),
  },
  {
    id: 'T2', name: 'Score', ask: 'What is your Movement Score today, and what could you improve?',
    words: ['movement score', 'score', 'improve', 'room to grow', 'today'],
    steps: [], // the answer is on Today
    answer: async (p) => {
      const t = await p.locator('main').innerText();
      return `${t.match(/Movement Score\s+(\d+)/)?.[1]}, ${t.match(/Room to grow: (.+)/)?.[1]}`;
    },
    expect: '67, Left–right balance',
  },
  {
    id: 'T3', name: 'Heel', ask: 'Which foot puts more weight on the heel?',
    words: ['heel', 'foot', 'feet', 'weight', 'pressure'],
    steps: [
      { label: 'Insights tab', find: (p) => p.locator('nav.tabbar').getByRole('button', { name: 'Insights' }) },
      { label: 'Foot pressure tile', find: (p) => p.getByRole('button', { name: 'Foot pressure' }) },
    ],
    answer: async (p) => {
      const cells = await p.locator('.pressure-table tr', { hasText: 'Heel' }).locator('td').allInnerTexts();
      const [l, r] = cells.map((c) => parseInt(c, 10));
      return `${l > r ? 'Left' : 'Right'} (${l}% vs ${r}%)`;
    },
    expect: 'Left (38% vs 27%)',
  },
  {
    id: 'T4', name: 'Change', ask: 'You played basketball yesterday. Check what changed and tell the app your leg is a little sore.',
    words: ['basketball', 'changed', 'change', 'leg', 'sore', 'tell', 'feel'],
    steps: [
      { label: 'Walking changed card', find: (p) => p.getByRole('button', { name: /walking changed after/i }) },
      { label: 'A little sore', find: (p) => p.getByRole('tab', { name: 'A little sore' }) },
    ],
    done: async (p) => (await p.locator('main').innerText()).includes('Today’s plan is paused'),
  },
  {
    id: 'T5', name: 'Activity', ask: 'Start today’s balance activity.',
    words: ['balance', 'activit', 'start', 'today'],
    steps: [
      { label: 'Activities tab', find: (p) => p.locator('nav.tabbar').getByRole('button', { name: 'Activities' }) },
      { label: 'Balance activity row', find: (p) => p.locator('button.row', { hasText: 'Balance ·' }).first() },
      { label: 'Start activity', find: (p) => p.getByRole('button', { name: 'Start activity' }) },
    ],
    done: async (p) => (await p.locator('main').innerText()).includes('remaining'),
  },
];

// Buttons a tester would not press while trying a task: they leave the test flow altogether
const OFF_LIMITS = /sample data|pair later|reset|stop/i;
const words = (s) => s.split(/\s+/).filter(Boolean).length;

// What the tester can see and tap right now
async function screen(page) {
  return page.locator('main button:visible, nav.tabbar button:visible').evaluateAll((els, FOLD) => els.map((el, i) => {
    const b = el.getBoundingClientRect();
    return {
      i, text: (el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim(),
      name: (el.getAttribute('aria-label') || el.querySelector('b')?.innerText || el.innerText || '').replace(/\s+/g, ' ').trim(),
      target: el.dataset.bot === 'target', primary: el.classList.contains('btn--primary'),
      below: b.top > FOLD, disabled: el.disabled || el.hasAttribute('aria-pressed') || el.getAttribute('aria-current') === 'page' || el.classList.contains('step-btn'), // choosing interests is not a wrong tap
    };
  }), FOLD);
}

// Seconds to read the visible part of a screen; a screen seen before is skimmed
async function readTime(page, me, seen) {
  const h = await page.locator('h1').first().innerText().catch(() => '');
  const text = await page.locator('main').evaluate((m, FOLD) => {
    let s = '';
    for (const el of m.querySelectorAll('p, h1, h2, b, button, label, dt, dd, th, td')) {
      const b = el.getBoundingClientRect();
      if (b.top < FOLD && b.bottom > 0 && !el.querySelector('p, b')) s += ' ' + el.innerText;
    }
    return s;
  }, FOLD);
  const skim = seen.has(h) ? 0.15 : 0.45;
  seen.add(h);
  return (words(text) * skim / me.wpm) * 60;
}

async function fillForm(page, me, log) {
  let t = 0;
  const year = me.typo ? String(me.born).slice(2) : String(me.born);
  await page.locator('#name').fill(me.name);
  await page.locator('#by').fill(year);
  t += (me.name.length + year.length) * 0.35 + 2 * me.tap;
  if (me.typo) {
    await page.getByRole('button', { name: 'Continue' }).click();
    t += me.tap + 4; // reads the error under the field
    log.push({ wrong: 'typed a two-digit birth year', cost: me.tap + 4 + 6 });
    await page.locator('#by').fill(String(me.born));
    t += 6;
  }
  return t;
}

// Replays the correct steps up to `upto`, with no time counted: how the bot gets back after a wrong tap
async function restore(page, task, snap, upto, me) {
  await page.evaluate(([k, v]) => (v == null ? localStorage.clear() : localStorage.setItem(k, v)), [KEY, snap]);
  await page.reload();
  await page.waitForTimeout(1100); // Today shows a sync skeleton first
  for (const s of task.steps.slice(0, upto)) await doStep(page, s, me, []);
}

// Pairing and the calibration walk enable Continue on their own
const waitReady = (page, s) => (s.waitEnabled || s.walk) && page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Continue' && !b.disabled), null, { timeout: 30000 });

async function doStep(page, s, me, log) {
  let t = 0;
  if (s.form) t += await fillForm(page, me, log);
  if (s.chips) for (const id of me.interests) {
    await page.getByRole('button', { name: new RegExp(`^${id}`, 'i') }).first().click();
    t += me.tap;
  }
  const el = s.find(page);
  await waitReady(page, s);
  if (s.waitEnabled) t += 3; // waits for both insoles to show "found"
  if (s.walk) t += 20 / between(me.r, 85, 110) * 60; // walks 20 steps at their own pace
  await el.click();
  await page.waitForTimeout(250);
  return t;
}

async function runTask(page, task, me) {
  const seen = new Set();
  const log = [];
  let time = 0, errors = 0, help = false;
  if (task.start === 'fresh') { await page.evaluate(() => localStorage.clear()); await page.reload(); }
  else {
    const go = page.getByRole('button', { name: 'Go to Today' });
    if (await go.count()) await go.click();
    await page.locator('nav.tabbar').getByRole('button', { name: 'Today' }).click(); }
  await page.waitForTimeout(1100); // Today shows a sync skeleton first
  const snap = await page.evaluate((k) => localStorage.getItem(k), KEY);
  time += 3; // listens to the task

  for (let i = 0; i < task.steps.length; i++) {
    const s = task.steps[i];
    const tried = new Set();
    let stuck = 0;
    await waitReady(page, s);
    for (;;) {
      const read = await readTime(page, me, seen);
      const target = s.find(page);
      await target.waitFor({ state: 'attached', timeout: 10000 });
      await target.evaluate((el) => { el.dataset.bot = 'target'; });
      const btns = (await screen(page)).filter((b) => !b.disabled && !OFF_LIMITS.test(b.text) && !tried.has(b.text));
      await target.evaluate((el) => { delete el.dataset.bot; });
      // Information scent: matching words pull, primary buttons stand out, below the fold needs a scroll
      const weight = (b) => {
        const lc = b.text.toLowerCase();
        const scent = task.words.filter((w) => lc.includes(w)).length;
        return Math.exp(1.2 * scent) * (b.primary ? 3 : 1) * (b.below ? 0.35 : 1) * (b.target ? 1 + 6 * me.tech : 1);
      };
      const total = btns.reduce((a, b) => a + weight(b), 0);
      let roll = me.r() * total, choice = btns[btns.length - 1];
      for (const b of btns) if ((roll -= weight(b)) <= 0) { choice = b; break; }
      const scroll = choice?.below ? 1.5 : 0;
      time += read + scroll; stuck += read + scroll;

      if (stuck > 60 && !help) { help = true; time += 10; } // moderator points to it after 60 s stuck
      if (!choice || choice.target || help) {
        if (!choice?.target && !help) help = true;
        time += me.tap + await doStep(page, s, me, log);
        break;
      }
      // Wrong tap: a real click, a look at where it went, then back
      errors++;
      tried.add(choice.text);
      await page.locator('main button:visible, nav.tabbar button:visible').nth(choice.i).click().catch(() => {});
      await page.waitForTimeout(250);
      const cost = me.tap + 3 + me.tap;
      log.push({ wrong: `“${choice.name}” instead of ${s.label}`, cost });
      time += cost; stuck += cost;
      await restore(page, task, snap, i, me);
      if (time > 300) return { result: '✗', time, errors, log };
    }
  }
  errors += log.filter((l) => !l.wrong.startsWith('tapped')).length;

  let ok = true, answer = null;
  if (task.answer) {
    time += await readTime(page, me, seen) + 4; // reads the screen and says the answer
    answer = await task.answer(page);
    ok = answer === task.expect;
  } else ok = await task.done(page);
  return { result: !ok ? '✗' : help ? '~' : '✓', time, errors, log, answer };
}

// Single Ease Question, 1–7: modelled from what happened, not asked
function seq(r, task, expected) {
  if (r.result === '✗') return 2;
  const over = Math.max(0, r.time / expected - 1);
  return Math.max(1, Math.min(7, Math.round(7 - r.errors * 0.8 - (r.result === '~' ? 2 : 0) - over * 1.5)));
}
// System Usability Scale, 0–100: modelled from success, errors and ease, not asked
function sus(rows, me) {
  const alone = rows.filter((r) => r.result === '✓').length / rows.length;
  const errs = rows.reduce((a, r) => a + r.errors, 0);
  const ease = rows.reduce((a, r) => a + r.seq, 0) / rows.length;
  const s = 30 + 30 * alone + 6 * (ease - 4) - 2 * errs + between(me.r, -6, 6);
  return Math.round(Math.max(0, Math.min(100, s)) / 2.5) * 2.5;
}
const EXPECTED = { T1: 110, T2: 15, T3: 20, T4: 25, T5: 25 }; // seconds a careful first-time user needs

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const testers = [];
  for (let i = 0; i < N; i++) {
    const me = persona(i);
    const page = await browser.newPage({ viewport: VIEW });
    await page.goto(URL);
    const rows = [];
    for (const task of TASKS) {
      const r = await runTask(page, task, me);
      r.task = task.id; r.time = Math.round(r.time); r.seq = seq(r, task, EXPECTED[task.id]);
      rows.push(r);
      // A tester who could not pair still does the other tasks on sample data
      if (task.id === 'T1' && r.result === '✗') { await page.evaluate(() => localStorage.clear()); await page.reload(); await page.getByRole('button', { name: 'Explore with sample data' }).click(); }
    }
    // Main problem: the task where the most time went on detours, and the first detour there
    const worst = rows.filter((r) => r.log.length).sort((a, b) => b.log.reduce((x, l) => x + l.cost, 0) - a.log.reduce((x, l) => x + l.cost, 0))[0];
    const t = {
      id: me.id, age: me.age, gender: me.gender, phone: me.phone, active: `${me.sport}, ${me.times}× a week`,
      tasks: rows.map(({ task, result, time, errors, seq, answer, log }) => ({ task, result, time, errors, seq, answer, wrongTaps: log.map((l) => l.wrong) })),
      errors: rows.reduce((a, r) => a + r.errors, 0),
      seqAvg: Math.round(rows.reduce((a, r) => a + r.seq, 0) / rows.length * 10) / 10,
      sus: sus(rows, me),
      problem: worst ? `${worst.task}: ${worst.log[0].wrong}${worst.log.length > 1 ? ` (+${worst.log.length - 1} more)` : ''}` : 'No wrong taps',
    };
    testers.push(t);
    console.log(t.id, t.tasks.map((x) => `${x.result}${x.time}`).join(' '), 'err', t.errors, 'SUS', t.sus, '|', t.problem);
    await page.close();
  }
  await browser.close();

  const ids = TASKS.map((x) => x.id);
  const avg = (a) => Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10;
  const summary = {
    successAlone: Object.fromEntries(ids.map((id, k) => [id, Math.round(testers.filter((t) => t.tasks[k].result === '✓').length / N * 100)])),
    successAny: Object.fromEntries(ids.map((id, k) => [id, Math.round(testers.filter((t) => t.tasks[k].result !== '✗').length / N * 100)])),
    avgTime: Object.fromEntries(ids.map((id, k) => [id, avg(testers.map((t) => t.tasks[k].time))])),
    errors: avg(testers.map((t) => t.errors)), seqAvg: avg(testers.map((t) => t.seqAvg)), sus: avg(testers.map((t) => t.sus)),
  };
  // Wrong taps by task, most common first: the design findings
  const counts = {};
  for (const t of testers) for (const x of t.tasks) for (const w of x.wrongTaps) {
    const k = `${x.task}: ${w}`; counts[k] = (counts[k] || 0) + 1;
  }
  summary.findings = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([what, n]) => ({ what, testers: n }));

  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ simulated: true, generated: new Date().toISOString(), testers, summary }, null, 2));
  const cell = (x) => `${x.result} ${x.time}`;
  const csv = [['Tester', 'Age', 'Gender', 'Phone use', 'Weekly activity', ...TASKS.map((x) => `${x.id} ${x.name}`), 'Errors', 'SEQ avg (modelled)', 'SUS (modelled)', 'Main problem seen']]
    .concat(testers.map((t) => [t.id, t.age, t.gender, t.phone, t.active, ...t.tasks.map(cell), t.errors, t.seqAvg, t.sus, t.problem]))
    .concat([['Success % (alone)', '', '', '', '', ...ids.map((id) => `${summary.successAlone[id]}%`), '', '', '', '']])
    .concat([['Average', '', '', '', '', ...ids.map((id) => `${summary.avgTime[id]} s`), summary.errors, summary.seqAvg, summary.sus, '']])
    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  fs.writeFileSync(path.join(OUT, 'results.csv'), '﻿' + csv);
  console.log(JSON.stringify(summary, null, 2));
})();

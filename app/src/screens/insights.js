import { state } from '../store.js';
import { headline, icon, seg, columns, shareLine, footMap, tag, link, sheet, esc } from '../ui.js';
import { fmt, change, changeWords, dow, shortDate, dayLabel, balanceWords, timingWords, summarize } from '../lib/summary.js';
import { today, rolling, days } from '../model.js';

function period(range) {
  if (range === 'today') {
    const all = days(), t = all[all.length - 1], h = new Date().getHours() + 1, full = all[all.length - 2];
    // Compare with yesterday up to the same hour, not yesterday's full day.
    const ySteps = full.hourly.slice(0, h).reduce((a, b) => a + b, 0), r = ySteps / (full.steps || 1);
    const y = { ...full, steps: ySteps, walkingMin: Math.round(full.walkingMin * r), briskMin: Math.round(full.briskMin * r) };
    return { cur: [t], prev: [y], s: summarize([t], state.user.stepGoal), p: summarize([y], state.user.stepGoal), vs: ' on yesterday at this time' };
  }
  const n = range === 'week' ? 7 : 28;
  return { ...rolling(n), vs: range === 'week' ? ' on the week before' : ' on the 4 weeks before' };
}

export function insightsView() {
  const range = state.ui.range;
  const p = period(range);
  const sel = state.ui.sel;
  return `<main class="screen">
    <div class="topbar"><span class="date">Insights</span><button class="iconbtn" aria-label="How your insoles measure" data-action="open-measure">${icon('info', 22)}</button></div>
    ${headline('Your', 'movement')}
    ${seg([['today', 'Today'], ['week', '7 days'], ['month', '4 weeks']], range, { action: 'range' })}
    ${stepsCard(range, p, sel)}
    ${rhythmCard(p)}
    ${balanceCard(range, p, sel)}
    ${timingCard(p)}
    ${link('How your insoles measure', { action: 'open-measure' })}
  </main>`;
}

function stepsCard(range, p, sel) {
  const goal = state.user.stepGoal;
  let chart, readout;
  if (range === 'today') {
    const t = today(), hours = t.hourly.slice(5, 22);
    const labels = hours.map((_, i) => { const h = i + 5; return h === 12 ? '12p' : h > 12 ? `${h - 12}p` : `${h}a`; });
    const i = sel.steps ?? -1;
    chart = columns({ id: 'steps', values: hours, labels, labelEvery: 3, highlight: i, format: fmt });
    readout = i >= 0 ? `<b>${labels[i]}</b> · ${fmt(hours[i])} steps` : 'Tap a column to see that hour.';
    return card('Steps today', `${fmt(t.steps)}`, 'steps', changeWords(change(p.s.total, p.p.total), p.vs), chart, readout,
      'Steps are counted by the motion sensor in each insole and confirmed by the pressure sensors, so arm movements and car rides don’t count.');
  }
  const list = p.cur, i = sel.steps ?? list.length - 1;
  const labels = list.map((d) => (range === 'week' ? dow(d.date) : shortDate(d.date)));
  chart = columns({ id: 'steps', values: list.map((d) => d.steps), labels, goal, highlight: i, labelEvery: range === 'week' ? 1 : 7, format: fmt });
  readout = list[i] ? `<b>${dayLabel(list[i].date)}</b> · ${fmt(list[i].steps)} steps${list[i].steps >= goal ? ' · goal reached' : ''}` : '';
  return card('Steps, daily average', fmt(p.s.avg), 'a day', changeWords(change(p.s.avg, p.p.avg), p.vs), chart, readout,
    `You reached your ${fmt(goal)}-step goal on ${p.s.goalDays} of ${p.s.days} days.`);
}

function card(title, value, unit, delta, chart, readout, note) {
  return `<section class="card">
    <h3>${title}</h3>
    <div class="row between wrap"><span class="big">${value}<small>${unit}</small></span></div>
    <span class="pill neutral" style="align-self:flex-start">${delta}</span>
    ${chart}
    <div class="readout" aria-live="polite">${readout}</div>
    <p class="muted">${note}</p>
  </section>`;
}

function rhythmCard(p) {
  const c = p.s.cadence, pc = p.p.cadence;
  return `<section class="card stone">
    <h3>Walking rhythm</h3>
    <div class="row between wrap"><span class="big">${c ? Math.round(c) : '–'}<small>steps a minute</small></span></div>
    <span class="pill neutral" style="align-self:flex-start">${changeWords(change(c, pc), p.vs)}</span>
    <div class="grid2">
      <div><span class="muted">Walking time</span><br><b class="num" style="font-size:var(--fs-lg)">${fmt(p.s.walkingMin)} min</b></div>
      <div><span class="muted">Brisk walking</span><br><b class="num" style="font-size:var(--fs-lg)">${fmt(p.s.briskMin)} min</b></div>
    </div>
    <p class="muted">Rhythm is how many steps you take per minute while walking. Around 100 or more usually means a brisk pace that’s good for your heart and legs.</p>
  </section>`;
}

function balanceCard(range, p, sel) {
  const avgZones = (side) => {
    const keys = ['heel', 'outer', 'ball', 'toe'], o = {};
    keys.forEach((k) => { o[k] = Math.round(p.cur.reduce((s, d) => s + d.pressure[side][k], 0) / p.cur.length); });
    return o;
  };
  const L = avgZones('left'), R = avgZones('right');
  const share = p.s.leftShare;
  const list = p.cur.filter((d) => d.leftShare != null);
  const i = sel.bal ?? list.length - 1;
  const line = range === 'today' || list.length < 2 ? '' : `
    <div class="eyebrow">Left foot share over time</div>
    ${shareLine({ id: 'bal', values: list.map((d) => d.leftShare), labels: list.map((d) => shortDate(d.date)), selected: i })}
    <div class="readout" aria-live="polite">${list[i] ? `<b>${dayLabel(list[i].date)}</b> · left ${list[i].leftShare}%, right ${(100 - list[i].leftShare).toFixed(1)}%` : ''}</div>`;
  return `<section class="card">
    <h3>Left and right feet</h3>
    <div class="row between wrap"><span class="big">${share == null ? '–' : `${Math.round(share)}<small>/</small>${100 - Math.round(share)}`}</span><span class="pill neutral">${balanceWords(share)}</span></div>
    <div class="feet">
      <figure>${footMap(L, 'left')}<figcaption class="legend"><span><i style="background:var(--series-left)"></i><b style="color:var(--ink)">Left</b></span></figcaption></figure>
      <figure>${footMap(R, 'right')}<figcaption class="legend"><span><i style="background:var(--series-right)"></i><b style="color:var(--ink)">Right</b></span></figcaption></figure>
    </div>
    <table class="ztable"><caption class="sr">Share of each foot’s pressure by zone</caption>
      <thead><tr><th scope="col">Zone</th><th scope="col">Left</th><th scope="col">Right</th></tr></thead>
      <tbody>${[['heel', 'Heel'], ['ball', 'Ball of foot'], ['outer', 'Outer midfoot'], ['toe', 'Big toe']].map(([k, n]) => `<tr><th scope="row">${n}</th><td>${L[k]}%</td><td>${R[k]}%</td></tr>`).join('')}</tbody></table>
    ${line}
    <p class="muted">How your weight is shared between your feet while you walk, and where each foot takes pressure. Small differences are normal. We’ll let you know if yours changes a lot from your usual pattern.</p>
  </section>`;
}

function timingCard(p) {
  return `<section class="card flat">
    <div class="row between wrap"><h3>Step timing</h3>${tag('Experimental')}</div>
    <div class="row between wrap"><span class="mid">${timingWords(p.s.stepTimingCv)}</span><span class="muted num">varies ${p.s.stepTimingCv?.toFixed(1) ?? '–'}% step to step</span></div>
    <p class="muted">How regular the time between your steps is. We’re still testing this measure against lab equipment, so treat it as a rough guide, not a health assessment.</p>
  </section>`;
}

export function measureSheet() {
  const rows = [
    ['Steps, walking time, rhythm', 'Measured', 'Motion sensor and pressure sensors in each insole'],
    ['Left and right weight share', 'Measured', 'Pressure sensors, compared between feet'],
    ['Pressure by foot zone', 'Measured', '4 pressure points: heel, outer midfoot, ball, big toe'],
    ['Step timing', 'Experimental', 'Calculated from step times. Still being validated'],
  ];
  return sheet('How your insoles measure', `
    <p class="muted">Each insole has 4 thin pressure sensors and 1 motion sensor. They record while you walk and send a summary to this app over Bluetooth.</p>
    <div class="list">${rows.map(([a, b, c]) => `<div class="li"><span class="grow"><b>${esc(a)}</b><br><span class="sub">${esc(c)}</span></span>${b === 'Measured' ? `<span class="pill good">${icon('check', 16)}${b}</span>` : tag(b)}</div>`).join('')}</div>
    <div class="banner info"><span class="ic">${icon('shield')}</span><div class="grow"><b>Wellness information, not a diagnosis</b><span>Seed helps you understand how you move. It can’t detect illness or replace your doctor. If you have pain, dizziness or a fall, talk to a health professional.</span></div></div>`);
}

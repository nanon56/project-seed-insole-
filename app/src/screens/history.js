import { state } from '../store.js';
import { headline, icon, iconButton, pairedColumns, progress, link, sheet, button, esc } from '../ui.js';
import { fmt, change, changeWords, dayLabel, shortDate, longDate, balanceWords, addDays, weekOf } from '../lib/summary.js';
import { weekSummary, days, todayIso, activities } from '../model.js';

export function historyView() {
  const off = state.ui.weekOffset;
  const w = weekSummary(off), prev = weekSummary(off - 1);
  const goal = state.user.stepGoal;
  const label = off === 0 ? 'This week' : off === -1 ? 'Last week' : `${-off} weeks ago`;
  const nav = `<div class="row between">
      ${iconButton('chevL', 'Previous week', { action: 'week', value: -1 })}
      <div style="text-align:center"><b>${label}</b><br><span class="muted num">${shortDate(w.start)} – ${shortDate(w.end)}</span></div>
      ${off < 0 ? iconButton('chevR', 'Next week', { action: 'week', value: 1 }) : '<span style="width:48px"></span>'}
    </div>`;

  if (!w.list.length || w.s.total === 0) {
    const first = days()[0].date;
    return `<main class="screen"><div class="topbar"><span class="date">History</span></div>${headline('Your', 'progress')}${nav}
      <section class="card flat" style="align-items:center;text-align:center;padding-block:40px">
        ${icon('history', 40)}<h3>No walking recorded this week</h3>
        <p class="muted">Your insoles started recording on ${longDate(first)}. Weeks before that stay empty.</p>
        ${button('Go to this week', { action: 'week-reset' }, { variant: 'secondary' })}
      </section></main>`;
  }

  const sel = state.ui.sel.cmp ?? -1;
  const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const a = labels.map((_, i) => w.list[i]?.steps ?? 0), b = labels.map((_, i) => prev.list[i]?.steps ?? 0);
  const cmpReadout = sel >= 0 ? `<b>${dayLabel(addDays(w.start, sel))}</b> · ${fmt(a[sel])} steps, vs ${fmt(b[sel])} the week before` : 'Tap a day to compare.';
  const ch = change(w.s.avg, prev.s.avg);

  return `<main class="screen">
    <div class="topbar"><span class="date">History</span></div>
    ${headline('Your', 'progress')}
    ${nav}
    <div class="mstack">
      <div class="mcard a"><span class="top"><span>Steps this week</span><span class="muted num">${w.list.length < 7 ? `${w.list.length} of 7 days so far` : ''}</span></span>
        <span class="bottom"><span class="big">${fmt(w.s.total)}</span></span>
        <span class="muted">${fmt(w.s.avg)} a day on average · ${changeWords(ch, ' on the week before')}</span></div>
      <div class="mcard b"><span class="top"><span>Goal days</span><span class="muted num">Goal ${fmt(goal)} steps</span></span>
        <span class="bottom"><span class="big">${w.s.goalDays}<small>of ${w.list.length}</small></span></span>${progress((w.s.goalDays / 7) * 100)}</div>
      <div class="mcard c"><span class="top"><span>Walking time</span><span class="muted num">Brisk ${fmt(w.s.briskMin)} min</span></span>
        <span class="bottom"><span class="big">${fmt(w.s.walkingMin)}<small>min</small></span><span class="muted">${changeWords(change(w.s.walkingMin, prev.s.walkingMin))}</span></span></div>
    </div>

    <section class="card">
      <h3>Compared with the week before</h3>
      <div class="legend"><span><i style="background:var(--ink)"></i>${label}</span><span><i style="background:repeating-linear-gradient(45deg,var(--muted) 0 1.5px,var(--surface-2) 1.5px 4px)"></i>Week before</span></div>
      ${pairedColumns({ id: 'cmp', a, b, labels })}
      <div class="readout" aria-live="polite">${cmpReadout}</div>
    </section>

    <section class="card stone">
      <div class="row between"><h3>Last 8 weeks</h3><span class="muted">Mon – Sun</span></div>
      ${goalMatrix()}
      <div class="legend"><span><i style="background:var(--ink);border-radius:50%"></i>Goal reached</span><span><i style="border:2px solid var(--ink);border-radius:50%"></i>Walked</span><span><i style="background:color-mix(in srgb,var(--ink) 10%,transparent);border-radius:50%"></i>No data</span></div>
    </section>

    <h2 class="section">Day by day</h2>
    <div class="list">${w.list.slice().reverse().map((d) => `<button class="li" data-action="open-day" data-id="${d.date}">
        <span class="grow"><b>${dayLabel(d.date)}</b><br><span class="sub num">${fmt(d.steps)} steps · ${d.walkingMin} min</span>${progress((d.steps / goal) * 100, 'accent')}</span>
        ${d.steps >= goal ? `<span class="pill good">${icon('check', 16)}Goal</span>` : ''}${icon('chevR', 22)}</button>`).join('')}</div>

    <section class="card lilac">
      <span class="eyebrow">Next step</span>
      <p style="font-size:var(--fs-lg);line-height:1.4">${nextStep(w)}</p>
      ${link('Open today’s plan', { go: 'plan' })}
    </section>
  </main>`;
}

function nextStep(w) {
  const goalDays = w.s.goalDays, n = w.list.length;
  if (goalDays >= Math.ceil(n * 0.7)) return 'You’re meeting your goal most days. Keep the routine, and consider a strength activity twice a week.';
  const quiet = w.list.reduce((m, d) => (d.steps < m.steps ? d : m), w.list[0]);
  return `${dayLabel(quiet.date).split(' ')[0]} was your quietest day. A short afternoon walk on days like that would lift your weekly average.`;
}

function goalMatrix() {
  const goal = state.user.stepGoal, map = new Map(days().map((d) => [d.date, d]));
  const t = todayIso();
  let html = '';
  for (let wk = -7; wk <= 0; wk++) {
    const { start } = weekOf(t, wk);
    for (let i = 0; i < 7; i++) {
      const iso = addDays(start, i), d = map.get(iso);
      const cls = iso > t ? 'future' : !d ? 'none' : d.steps >= goal ? 'met' : d.steps > 0 ? 'part' : 'none';
      html += `<span class="d ${cls}" title="${shortDate(iso)}"><span class="sr">${shortDate(iso)}: ${cls === 'met' ? 'goal reached' : cls === 'part' ? 'walked' : 'no data'}</span></span>`;
    }
  }
  return `<div class="dots" style="gap:6px">${html}</div>`;
}

export function daySheet(iso) {
  const d = days().find((x) => x.date === iso);
  const goal = state.user.stepGoal;
  const done = (state.completed[iso] || []).map((id) => activities.find((a) => a.id === id)?.title).filter(Boolean);
  return sheet(dayLabel(iso), `
    <div class="card aqua"><span class="muted">Steps</span><span class="big">${fmt(d.steps)}</span>${progress((d.steps / goal) * 100)}<span class="muted">${d.steps >= goal ? 'Goal reached' : `${fmt(goal - d.steps)} short of your goal`}</span></div>
    <div class="list">
      <div class="li"><span class="grow">Walking time</span><span class="val">${d.walkingMin} min</span></div>
      <div class="li"><span class="grow">Brisk walking</span><span class="val">${d.briskMin} min</span></div>
      <div class="li"><span class="grow">Walking rhythm</span><span class="val">${d.cadence ?? '–'} steps/min</span></div>
      <div class="li"><span class="grow">Left / right</span><span class="val">${d.leftShare == null ? '–' : `${Math.round(d.leftShare)} / ${100 - Math.round(d.leftShare)} · ${balanceWords(d.leftShare)}`}</span></div>
      <div class="li"><span class="grow">Activities done</span><span class="val">${done.length ? done.map(esc).join(', ') : 'None'}</span></div>
    </div>`);
}

import { state } from '../store.js';
import { headline, icon, statusPill, progress, button, link, esc } from '../ui.js';
import { fmt, dayLabel, greeting, balanceWords, change, dow } from '../lib/summary.js';
import { today, rolling, deviceHealth, todaysPlan, doneToday, reasonCtx, weekSummary } from '../model.js';

export function loadingView() {
  return `<main class="screen" aria-busy="true">
    <div class="topbar"><span class="date">Syncing your insoles…</span></div>
    <div class="sk" style="height:76px;border-radius:16px"></div>
    <div class="sk" style="height:180px"></div><div class="sk" style="height:120px"></div><div class="sk" style="height:140px"></div>
  </main>`;
}

export function todayView() {
  const t = today(), u = state.user, health = deviceHealth(), r = rolling();
  const pct = (t.steps / u.stepGoal) * 100;
  const toGo = u.stepGoal - t.steps;
  const plan = todaysPlan();
  const next = plan.find((a) => !doneToday(a.id));
  const doneCount = plan.filter((a) => doneToday(a.id)).length;
  const wk = weekSummary(0);
  const hour = new Date().getHours();

  const conn = `<button class="pill ${health.kind}" data-go="insoles" aria-label="Insole status: ${health.short}. Open insoles.">${icon(health.kind === 'good' ? 'bt' : 'alert', 16)}${health.short}${health.kind === 'good' ? ` · synced ${syncAgo()}` : ''}</button>`;

  const banner = health.kind === 'bad' ? `<div class="banner bad" role="alert"><span class="ic">${icon('alert')}</span><div class="grow"><b>${health.short}</b><span>Steps from that foot aren’t being recorded. It usually takes a minute to fix.</span>${link('Fix connection', { action: 'open-troubleshoot' })}</div></div>` : '';

  const note = state.sampleNoteDismissed ? '' : `<div class="banner info"><span class="ic">${icon('info')}</span><div class="grow"><span>This prototype shows sample movement data, not readings from real insoles.</span></div><button class="iconbtn" aria-label="Dismiss note" data-action="dismiss-note">${icon('x', 20)}</button></div>`;

  const empty = t.steps === 0;
  const stepsCard = `<button class="mcard a" data-go="insights">
      <span class="top"><span>Steps today</span><span class="muted num">Goal ${fmt(u.stepGoal)}</span></span>
      <span class="bottom"><span class="big">${fmt(t.steps)}</span></span>
      ${progress(pct)}
      <span class="muted">${empty ? 'No steps yet today. Your insoles start counting on your first walk.' : toGo > 0 ? `${fmt(toGo)} steps to reach your goal` : `Goal reached ${icon('check', 18)} ${fmt(-toGo)} extra steps`}</span>
    </button>`;
  const timeCard = `<button class="mcard b" data-go="insights">
      <span class="top"><span>Walking time</span><span class="muted">${t.bouts} walk${t.bouts === 1 ? '' : 's'}</span></span>
      <span class="bottom"><span class="big">${t.walkingMin}<small>min</small></span><span class="muted" style="text-align:right">Brisk<br><b class="num" style="color:var(--ink)">${t.briskMin} of ${u.briskGoal} min</b></span></span>
    </button>`;
  const balCard = `<button class="mcard c" data-go="insights">
      <span class="top"><span>Left / right balance</span><span class="muted">% of weight</span></span>
      <span class="bottom"><span class="big">${t.leftShare == null ? '–' : `${Math.round(t.leftShare)}<small>/</small>${100 - Math.round(t.leftShare)}`}</span><span class="muted" style="text-align:right;max-width:13ch">${t.leftShare == null ? '' : balanceWords(t.leftShare)}</span></span>
    </button>`;

  const ch = change(r.s.avg, r.p.avg);
  const insight = empty ? '' : `<section class="card">
      <span class="eyebrow">What your insoles noticed</span>
      <p style="font-size:var(--fs-lg);line-height:1.4">${insightText(r, ch)}</p>
      ${link('See your movement', { go: 'insights' })}
    </section>`;

  const rec = next ? `<section class="card lilac" aria-labelledby="rec-title">
      <div class="row between"><span class="eyebrow">Suggested for today</span><span class="muted num">${doneCount} of ${plan.length} done</span></div>
      <h3 id="rec-title" style="font-size:var(--fs-xl);font-weight:500">${esc(next.title)}</h3>
      <div class="row wrap"><span class="pill neutral">${icon('clock', 16)}${next.minutes} min</span><span class="pill neutral">${next.intensity}</span><span class="pill neutral">${next.kind}</span></div>
      <p class="muted">${next.why(reasonCtx())}</p>
      <div class="row">${button('Start', { action: 'start', id: next.id }, { ic: 'play' })}${button('See steps', { action: 'open-activity', id: next.id }, { variant: 'secondary' })}</div>
    </section>` : `<section class="card lilac"><span class="eyebrow">Suggested for today</span><h3>All ${plan.length} activities done ${icon('check', 20)}</h3><p class="muted">That’s a full day. Rest is part of the plan too.</p>${link('See your plan', { go: 'plan' })}</section>`;

  const week = `<section class="card stone">
      <div class="row between"><h3>This week</h3><span class="muted num">${wk.s.goalDays} of 7 goal days</span></div>
      <div class="dots" role="list">${weekDots(wk)}</div>
      ${link('See your progress', { go: 'history' })}
    </section>`;

  return `<main class="screen">
    <div class="topbar"><span class="date">${dayLabel(t.date)}</span>${`<button class="iconbtn" aria-label="Profile and settings" data-go="profile">${icon('user', 22)}</button>`}</div>
    <div class="stack" style="gap:14px">${headline(`${greeting(hour)},`, esc(u.name))}<div>${conn}</div></div>
    ${banner}${note}
    <div class="mstack">${stepsCard}${timeCard}${balCard}</div>
    ${insight}${rec}${week}
  </main>`;
}

function insightText(r, ch) {
  if (ch == null) return 'Keep wearing your insoles. After a week we can show you how your walking changes.';
  const steady = r.s.stepTimingCv != null && r.s.stepTimingCv < 4.5;
  const dir = Math.abs(ch) < 3 ? 'about as much as' : ch > 0 ? `${ch}% more than` : `${-ch}% less than`;
  return `You walked ${dir} the week before, averaging ${fmt(r.s.avg)} steps a day.${steady ? ' Your step rhythm stayed even.' : ''}`;
}

export function weekDots(wk) {
  const goal = state.user.stepGoal;
  const out = [];
  for (let i = 0; i < 7; i++) {
    const d = wk.list[i];
    const label = ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i];
    const cls = !d ? 'future' : d.steps >= goal ? 'met' : d.steps > 0 ? 'part' : 'none';
    const words = !d ? 'no data yet' : d.steps >= goal ? `goal reached, ${fmt(d.steps)} steps` : d.steps > 0 ? `${fmt(d.steps)} steps, under goal` : 'no walking recorded';
    out.push(`<div role="listitem" style="display:flex;flex-direction:column;align-items:center;gap:6px"><span class="d ${cls}" title="${d ? dow(d.date) : ''}"><span class="sr">${label}: ${words}</span></span><span class="lbl" aria-hidden="true">${label}</span></div>`);
  }
  return out.join('');
}

export function syncAgo() {
  const m = Math.round((Date.now() - state.lastSync) / 60000);
  return m < 1 ? 'just now' : `${m} min ago`;
}

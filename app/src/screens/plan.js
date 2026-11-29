import { state } from '../store.js';
import { headline, icon, button, progress, sheet, esc, iconButton } from '../ui.js';
import { fmt } from '../lib/summary.js';
import { activities, todaysPlan, doneToday, reasonCtx, today } from '../model.js';

const pills = (a) => `<div class="row wrap"><span class="pill neutral">${icon('clock', 16)}${a.minutes} min</span><span class="pill neutral">${a.intensity}</span><span class="pill neutral">${a.kind}</span></div>`;

function actionsFor(a) {
  return doneToday(a.id)
    ? `<div class="row wrap"><span class="pill good">${icon('check', 16)}Done today</span>${button('Undo', { action: 'undo', id: a.id }, { variant: 'ghost' })}</div>`
    : `<div class="row wrap">${button('Start', { action: 'start', id: a.id }, { ic: 'play' })}${button('Mark as done', { action: 'complete', id: a.id }, { variant: 'secondary' })}</div>`;
}

export function planView() {
  const plan = todaysPlan();
  const done = plan.filter((a) => doneToday(a.id)).length;
  const others = activities.filter((a) => !plan.includes(a));
  const ctx = reasonCtx();
  return `<main class="screen">
    <div class="topbar"><span class="date">Plan</span></div>
    ${headline('Today’s', 'activities')}
    <section class="card aqua">
      <div class="row between"><b>${done === plan.length ? 'All done for today' : `${done} of ${plan.length} done`}</b><span class="muted num">${plan.reduce((s, a) => s + a.minutes, 0)} min in total</span></div>
      ${progress((done / plan.length) * 100)}
      <p class="muted">Chosen from your last 7 days of walking. Do them in any order, or skip one. Your plan updates tomorrow.</p>
    </section>
    ${plan.map((a) => `<section class="card${doneToday(a.id) ? ' flat' : ''}">
      <button class="li" style="padding:0;border:0;min-height:0" data-action="open-activity" data-id="${a.id}">
        <span class="grow"><h3>${esc(a.title)}</h3></span>${icon('chevR', 22)}
      </button>
      ${pills(a)}
      <p class="muted">${a.why(ctx)}</p>
      ${actionsFor(a)}
    </section>`).join('')}
    <h2 class="section">More activities</h2>
    <div class="list">${others.map((a) => `<button class="li" data-action="open-activity" data-id="${a.id}"><span class="grow"><b>${esc(a.title)}</b><br><span class="sub">${a.kind} · ${a.minutes} min · ${a.intensity}</span></span>${doneToday(a.id) ? `<span class="pill good">${icon('check', 16)}Done</span>` : icon('chevR', 22)}</button>`).join('')}</div>
    <p class="foot-note">Stop any activity if you feel pain, dizziness or shortness of breath. Check with your doctor before starting a new exercise routine.</p>
  </main>`;
}

export function activitySheet(id) {
  const a = activities.find((x) => x.id === id);
  return sheet(esc(a.title), `
    ${pills(a)}
    <div class="card lilac"><span class="eyebrow">Why it’s suggested</span><p>${a.why(reasonCtx())}</p></div>
    <div class="stack"><b>How to do it</b><ol class="steps">${a.steps.map((s) => `<li><span>${esc(s)}</span></li>`).join('')}</ol></div>
    <p><b>Effort: ${a.intensity}.</b> <span class="muted">${a.intensityHint}</span></p>
    <p class="foot-note">${icon('info', 16)} Stop if you feel pain or dizziness.</p>
    ${doneToday(a.id) ? `<span class="pill good" style="align-self:flex-start">${icon('check', 16)}Done today</span>` : `<div class="stack">${button('Start activity', { action: 'start', id: a.id }, { ic: 'play', block: true })}${button('I already did this', { action: 'complete', id: a.id }, { variant: 'secondary', block: true })}</div>`}`);
}

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function sessionView() {
  const s = state.ui.session, a = activities.find((x) => x.id === s.id);
  if (s.finished) return finishedView(a, s);
  const total = a.minutes * 60, left = Math.max(0, total - s.elapsed);
  return `<div class="full" role="dialog" aria-modal="true" aria-label="${esc(a.title)} in progress"><div class="inner">
    <div class="row between">${iconButton('x', 'End activity', { action: 'end-session' })}<span class="muted">Step ${s.step + 1} of ${a.steps.length}</span></div>
    <div class="stack" style="gap:4px"><span class="eyebrow">${a.kind} · ${a.intensity}</span><h1 class="headline" style="margin:0">${esc(a.title)}</h1></div>
    <div class="card aqua" style="align-items:center;text-align:center">
      <span class="muted">${s.paused ? 'Paused' : 'Time left'}</span>
      <span class="hero-num num" role="timer" aria-live="off">${mmss(left)}</span>
      ${a.tracksSteps ? `<span class="pill neutral">${icon('insole', 16)}<span class="num" data-live-steps>${fmt(s.liveSteps)}</span> steps from your insoles</span>` : ''}
    </div>
    <div class="card"><span class="eyebrow">Now</span><p style="font-size:var(--fs-xl);line-height:1.3;font-weight:500">${esc(a.steps[s.step])}</p>
      ${s.step < a.steps.length - 1 ? `<p class="muted">Next: ${esc(a.steps[s.step + 1])}</p>` : ''}</div>
    <div class="spacer"></div>
    <div class="row">
      ${button(s.paused ? 'Resume' : 'Pause', { action: 'pause' }, { ic: s.paused ? 'play' : 'pause', variant: 'secondary' })}
      ${s.step < a.steps.length - 1 ? button('Next step', { action: 'next-step' }, { block: true }) : button('Finish', { action: 'finish' }, { ic: 'check', block: true })}
    </div>
  </div></div>`;
}

function finishedView(a, s) {
  const t = today(), feel = state.feelings[a.id];
  return `<div class="full" role="dialog" aria-modal="true" aria-label="Activity complete"><div class="inner">
    <div class="spacer"></div>
    <span class="pill good" style="align-self:flex-start">${icon('check', 16)}Done</span>
    ${headline('Nice work.', `${esc(a.title)} complete`)}
    <div class="grid2">
      <div class="card stone"><span class="muted">Time</span><span class="mid num">${Math.max(1, Math.round(s.elapsed / 60))} min</span></div>
      <div class="card stone"><span class="muted">Steps today</span><span class="mid num">${fmt(t.steps)}</span></div>
    </div>
    <div class="stack"><b id="feel-l">How did it feel?</b>
      <div class="chips" role="group" aria-labelledby="feel-l">${['Too easy', 'Just right', 'Too hard'].map((f) => `<button class="chip" aria-pressed="${feel === f}" data-action="feel" data-id="${a.id}" data-value="${f}">${f}</button>`).join('')}</div>
      <span class="foot-note">${feel ? 'Thanks. We’ll use this to adjust future suggestions.' : 'Your answer helps us suggest the right level next time.'}</span></div>
    <div class="spacer"></div>
    ${button('Back to Today', { action: 'close-session', go: 'today' }, { block: true })}
    ${button('See your progress', { action: 'close-session', go: 'history' }, { block: true, variant: 'secondary' })}
  </div></div>`;
}

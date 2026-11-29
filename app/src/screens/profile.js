import { state } from '../store.js';
import { headline, icon, iconButton, toggle, button, sheet, esc } from '../ui.js';
import { fmt, longDate } from '../lib/summary.js';

export const PREFS = ['Walking', 'Golf', 'Yoga', 'Swimming', 'Tai chi', 'Dancing', 'Cycling', 'Gardening', 'Gym'];

export function prefChips(selected) {
  return `<div class="chips" role="group" aria-label="Activities you enjoy">${PREFS.map((p) => `<button class="chip" aria-pressed="${selected.includes(p)}" data-action="pref" data-value="${p}">${selected.includes(p) ? icon('check', 18) : ''}${p}</button>`).join('')}</div>`;
}

const stepper = (label, sub, value, unit, key, step) => `
  <div class="li"><span class="grow"><b>${label}</b><br><span class="sub">${sub}</span></span>
    <div class="stepper">${iconButton('minus', `Lower ${label.toLowerCase()}`, { action: 'goal', id: key, value: -step })}
      <span class="v" aria-live="polite">${fmt(value)}<br><span class="sub" style="font-weight:400">${unit}</span></span>
      ${iconButton('plus', `Raise ${label.toLowerCase()}`, { action: 'goal', id: key, value: step })}</div></div>`;

export function profileView() {
  const u = state.user, m = u.membership, n = state.notify, p = state.privacy;
  const initials = u.name.replace(/^khun\s+/i, '').slice(0, 1).toUpperCase();
  return `<main class="screen">
    <div class="topbar">${iconButton('chevL', 'Back to Today', { go: 'today' })}<span class="date">Profile</span><span style="width:48px"></span></div>
    <div class="row" style="gap:16px"><span style="width:64px;height:64px;border-radius:50%;background:var(--lilac);display:grid;place-items:center;font-size:var(--fs-xl);font-weight:500" aria-hidden="true">${esc(initials)}</span>
      ${headline(esc(u.name), 'Your profile')}</div>

    <section class="card aqua">
      <div class="row between"><b>${m.plan}</b><span class="pill good">${icon('check', 16)}${m.status}</span></div>
      <p class="muted">Insoles, insights and replacement insoles every 12 months, in one membership.</p>
      <div class="grid2"><div><span class="muted">Member since</span><br><b>${longDate(m.since)}</b></div><div><span class="muted">Renews</span><br><b>${longDate(m.renews)}</b></div></div>
    </section>

    <h2 class="section">Personal details</h2>
    <div class="list">
      <div class="li"><label class="grow" for="f-name"><b>Name</b><br><span class="sub">What the app calls you</span></label><input id="f-name" class="input" style="max-width:160px" value="${esc(u.name)}" data-field="name" autocomplete="name"></div>
      <div class="li"><span class="grow"><b>Year of birth</b></span><span class="val">${u.birthYear ?? 'Not set'}</span></div>
      <div class="li"><span class="grow"><b>Height</b><br><span class="sub">Helps estimate stride length</span></span><span class="val">${u.heightCm ? `${u.heightCm} cm` : 'Not set'}</span></div>
    </div>

    <h2 class="section">Goals</h2>
    <div class="list">
      ${stepper('Daily steps', 'Your daily target', u.stepGoal, 'steps', 'stepGoal', 500)}
      ${stepper('Brisk walking', 'Minutes at a brisk pace each day', u.briskGoal, 'min', 'briskGoal', 5)}
    </div>

    <h2 class="section">Activities you enjoy</h2>
    <p class="muted" style="margin:0">We use these to suggest activities you’ll actually want to do.</p>
    ${prefChips(u.prefs)}

    <h2 class="section">Notifications</h2>
    <div class="list">
      ${toggle('n-daily', n.daily, 'Evening summary', { sub: 'A short recap of your day at 8 pm' })}
      ${toggle('n-plan', n.plan, 'Activity reminders', { sub: 'A gentle nudge if you haven’t moved by 3 pm' })}
      ${toggle('n-weekly', n.weekly, 'Weekly report', { sub: 'Sunday evening' })}
      ${toggle('n-quiet', n.quiet, 'Quiet hours', { sub: 'No notifications from 9 pm to 7 am' })}
    </div>

    <h2 class="section">Privacy and data</h2>
    <div class="list">
      <button class="li" data-action="open-privacy"><span class="grow"><b>What we collect</b><br><span class="sub">And what we never collect</span></span>${icon('chevR', 22)}</button>
      ${toggle('p-research', p.research, 'Help improve Seed', { sub: 'Share anonymous movement data. Your name and contact details are never included.' })}
      ${toggle('p-care', p.care, 'Share reports with my doctor', { sub: 'Coming later. You’ll choose who sees what, and can stop sharing at any time.', disabled: true })}
    </div>

    <h2 class="section">About</h2>
    <div class="list">
      <div class="li"><span class="grow"><b>Theme</b></span><div class="seg" style="min-width:200px">${['light', 'dark'].map((t) => `<button type="button" aria-pressed="${(document.documentElement.dataset.theme || '') === t}" data-action="theme" data-value="${t}">${t === 'light' ? 'Light' : 'Dark'}</button>`).join('')}</div></div>
      <div class="li"><span class="grow sub">Seed gives wellness information and general activity suggestions. It does not diagnose conditions or replace advice from your doctor.</span></div>
    </div>
    ${button('Restart the prototype', { action: 'ask-reset' }, { variant: 'secondary', block: true })}
  </main>`;
}

export function privacySheet() {
  return sheet('What we collect', `
    <div class="stack"><b>From your insoles</b>
      <ul class="checks">${['Steps and walking time', 'Pressure from 4 points under each foot', 'Motion while you walk', 'Battery and connection status'].map((x) => `<li><label style="cursor:default">${icon('check', 22)}<span>${x}</span></label></li>`).join('')}</ul></div>
    <div class="stack"><b>From you</b><p class="muted">Your name, year of birth, height, goals and the activities you enjoy.</p></div>
    <div class="stack"><b>We never collect</b><p class="muted">Your location, contacts, photos or anything from other apps.</p></div>
    <div class="banner info"><span class="ic">${icon('lock')}</span><div class="grow"><span>Your data is encrypted and stored in your Seed account. Nothing is shared with anyone, including hospitals or insurers, unless you turn sharing on.</span></div></div>`);
}

export function resetSheet() {
  return sheet('Restart the prototype?', `
    <p class="muted">This clears your profile, goals and completed activities in this browser and starts again from the welcome screen.</p>
    ${button('Restart prototype', { action: 'reset' }, { block: true })}
    ${button('Keep my data', { action: 'close-sheet' }, { block: true, variant: 'secondary' })}`);
}

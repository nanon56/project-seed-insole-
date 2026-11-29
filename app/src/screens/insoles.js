import { state } from '../store.js';
import { headline, icon, statusPill, button, sheet, seg, toggle, progress, esc } from '../ui.js';
import { deviceHealth } from '../model.js';
import { syncAgo } from './today.js';

function sideCard(name, d) {
  const off = d.status === 'disconnected', low = !off && d.battery <= 15;
  const pill = off ? statusPill('bad', 'Not connected') : low ? statusPill('warn', 'Needs charging') : statusPill('good', 'Connected');
  return `<section class="card${off ? ' flat' : ''}" aria-label="${name} insole">
    <div class="row between"><span class="row" style="gap:8px">${icon('insole', 26)}<h3>${name}</h3></span>${pill}</div>
    <div><span class="muted">Battery</span><div class="row"><span class="mid num">${off ? '–' : `${d.battery}%`}</span></div>${off ? '' : progress(d.battery, low ? '' : 'accent')}</div>
    <span class="muted">${off ? 'Last seen 3 hours ago' : `Synced ${syncAgo()}`}</span>
  </section>`;
}

export function insolesView() {
  const dev = state.device, h = deviceHealth(), syncing = state.ui.syncing;
  const sim = dev.right.status === 'disconnected' ? 'off' : dev.left.battery <= 15 ? 'low' : 'ok';
  const banner = h.kind === 'bad'
    ? `<div class="banner bad" role="alert"><span class="ic">${icon('alert')}</span><div class="grow"><b>${h.short}</b><span>We can’t record that foot until it reconnects.</span>${button('Fix connection', { action: 'open-troubleshoot' }, { block: true })}</div></div>`
    : h.kind === 'warn'
      ? `<div class="banner warn" role="status"><span class="ic">${icon('alert')}</span><div class="grow"><b>${h.short}</b><span>Place it on the charger tonight. A full charge takes about 2 hours and lasts about 5 days.</span></div></div>`
      : '';
  return `<main class="screen">
    <div class="topbar"><span class="date">Insoles</span></div>
    ${headline('Your', 'insoles')}
    ${banner}
    <div class="grid2">${sideCard('Left', dev.left)}${sideCard('Right', dev.right)}</div>
    ${h.kind !== 'bad' ? button(syncing ? 'Syncing…' : 'Sync now', { action: 'sync' }, { ic: 'refresh', variant: 'secondary', block: true, disabled: syncing }) : ''}

    <h2 class="section">Help</h2>
    <div class="list">
      <button class="li" data-action="open-troubleshoot"><span class="grow"><b>Connection problems</b><br><span class="sub">Step-by-step help to reconnect</span></span>${icon('chevR', 22)}</button>
      <button class="li" data-action="open-pair"><span class="grow"><b>Pair new insoles</b><br><span class="sub">For a replacement or a second pair</span></span>${icon('chevR', 22)}</button>
      <button class="li" data-action="open-calibrate"><span class="grow"><b>Recalibrate</b><br><span class="sub">Stand still for 5 seconds. Do this after changing shoes</span></span>${icon('chevR', 22)}</button>
    </div>

    <h2 class="section">Settings</h2>
    <div class="list">
      ${toggle('autosync', dev.autosync !== false, 'Sync automatically', { sub: 'When the app is open and insoles are nearby' })}
      <div class="li"><span class="grow">Shoe size</span><span class="val">${esc(state.user.shoeSize)}</span></div>
      <div class="li"><span class="grow">Software</span><span class="val">Version ${dev.left.firmware} · Up to date</span></div>
      <div class="li"><span class="grow">Serial numbers</span><span class="val">${dev.left.serial}<br>${dev.right.serial}</span></div>
    </div>

    <section class="card flat">
      <div class="row between"><b>Prototype controls</b>${'<span class="pill tag">Demo only</span>'}</div>
      <p class="muted">Try the app’s connection states.</p>
      ${seg([['ok', 'Normal'], ['off', 'Right off'], ['low', 'Low battery']], sim, { action: 'simulate' })}
    </section>
  </main>`;
}

const TROUBLE = [
  ['bt', 'Bluetooth is on', 'Open your phone’s Settings and check Bluetooth is switched on.'],
  ['charge', 'The insole has charge', 'Put it on the charger for 10 minutes. The light turns green when it’s charging.'],
  ['wake', 'The insole is awake', 'Put your shoes on and take 5 or 6 steps. Insoles sleep after 30 minutes without movement.'],
  ['near', 'Your phone is close by', 'Keep your phone within 2 metres of your shoes.'],
];

export function troubleSheet() {
  const t = state.ui.trouble, h = deviceHealth();
  if (t.phase === 'searching') return sheet('Reconnecting…', `<div style="display:grid;place-items:center;gap:16px;padding:32px 0"><div class="spin" role="status" aria-label="Searching"></div><p class="muted">Looking for your insoles. Keep your shoes close to the phone.</p></div>`);
  if (h.kind !== 'bad' || t.phase === 'ok') return sheet('Connected', `
    <div style="display:grid;place-items:center;gap:12px;padding:16px 0;text-align:center">${statusPill('good', 'Both insoles connected')}<p class="muted">Your insoles are recording again. Anything they saved while offline has been synced.</p></div>
    ${button('Done', { action: 'close-sheet' }, { block: true })}`);
  const who = h.off.map(([n]) => n.toLowerCase()).join(' and ');
  return sheet(`Let’s reconnect your ${who} insole`, `
    ${t.phase === 'failed' ? `<div class="banner bad" role="alert"><span class="ic">${icon('alert')}</span><div class="grow"><b>Still can’t find the ${who} insole</b><span>Work through each check below, then try again.</span></div></div>` : '<p class="muted">Check each of these, then try reconnecting.</p>'}
    <ul class="checks">${TROUBLE.map(([k, title, sub]) => `<li><label><input type="checkbox" data-check="${k}" ${t.checks[k] ? 'checked' : ''}><span><b>${title}</b><br><span class="muted">${sub}</span></span></label></li>`).join('')}</ul>
    ${button('Try reconnecting', { action: 'reconnect' }, { ic: 'refresh', block: true })}
    <p class="foot-note">Still not working? Contact Seed support on 02 000 0000 (example number), 8 am – 8 pm every day.</p>`);
}

/** Pairing and calibration panel, shared by onboarding and the Insoles screen. */
export function pairPanel(phase, { onboarding = false } = {}) {
  if (phase === 'searching') return `<div style="display:grid;place-items:center;gap:16px;padding:32px 0;text-align:center"><div class="spin" role="status" aria-label="Searching"></div><b>Looking for your insoles…</b><p class="muted">Keep walking on the spot for a few steps.</p></div>`;
  if (phase === 'found') return `<div class="stack">${['Left', 'Right'].map((s) => `<div class="li" style="background:var(--surface);border-radius:16px;border:0">${icon('insole', 24)}<span class="grow"><b>${s} insole</b><br><span class="sub">Found nearby</span></span>${statusPill('good', 'Paired')}</div>`).join('')}
      <p>Next, a quick calibration so we know how you stand.</p>${button('Calibrate now', { action: 'pair', value: 'calibrating' }, { block: true })}</div>`;
  if (phase === 'calibrating') return `<div style="display:grid;place-items:center;gap:16px;padding:24px 0;text-align:center"><span class="hero-num num" aria-live="polite">${state.ui.calCount ?? 5}</span><b>Stand still, feet hip-width apart</b><p class="muted">Look straight ahead and keep your weight even.</p></div>`;
  if (phase === 'done') return `<div class="stack" style="text-align:center;align-items:center">${statusPill('good', 'Calibrated')}<p class="muted">Your insoles are ready.</p>${button(onboarding ? 'Continue' : 'Done', onboarding ? { action: 'onb-next' } : { action: 'close-sheet' }, { block: true })}</div>`;
  return `<ol class="steps">
      <li><span><b>Put the insoles in your shoes.</b><br><span class="muted">Logo side up. L goes in the left shoe, R in the right.</span></span></li>
      <li><span><b>Turn on Bluetooth</b> on this phone.</span></li>
      <li><span><b>Put your shoes on and take a few steps</b> to wake the insoles.</span></li>
    </ol>
    ${button('Search for insoles', { action: 'pair', value: 'searching' }, { ic: 'bt', block: true })}`;
}

export const pairSheet = () => sheet('Pair insoles', pairPanel(state.ui.pair || 'intro'));
export const calibrateSheet = () => sheet('Recalibrate', pairPanel(state.ui.pair || 'calibrating'));


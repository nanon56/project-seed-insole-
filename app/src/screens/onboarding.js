import { state } from '../store.js';
import { headline, icon, iconButton, button, esc } from '../ui.js';
import { prefChips } from './profile.js';
import { pairPanel } from './insoles.js';

const STEPS = 6;

const shell = (step, body, { back = true } = {}) => `<div class="full"><div class="inner">
  ${step > 0 ? `<div class="row">${back ? iconButton('chevL', 'Back', { action: 'onb-back' }) : '<span style="width:48px"></span>'}<div class="onb-progress" style="flex:1" aria-label="Step ${step} of ${STEPS - 1}">${Array.from({ length: STEPS - 1 }, (_, i) => `<i class="${i < step ? 'on' : ''}"></i>`).join('')}</div></div>` : ''}
  ${body}</div></div>`;

export function onboardingView() {
  const step = state.ui.onb, u = state.user;
  if (step === 0) return shell(0, `
    <span class="eyebrow" style="margin-top:12px">Seed smart insoles</span>
    <div class="spacer"></div>
    <h1 class="hero-num" style="margin:0"><span style="color:var(--muted)">Know how</span><br>you move.</h1>
    <p class="lede" style="font-size:var(--fs-lg)">Insoles that turn your everyday walking into clear insights, so you can keep doing what you love.</p>
    <div class="spacer"></div>
    ${button('Get started', { action: 'onb-next' }, { block: true })}
    ${button('I already have an account', { action: 'onb-skip' }, { block: true, variant: 'secondary' })}`);

  if (step === 1) return shell(1, `
    ${headline('Here’s how', 'Seed works')}
    ${[['insole', 'Measures as you walk', '4 pressure points and a motion sensor in each insole. Nothing to wear on your wrist.'],
      ['insights', 'Explains it simply', 'See your steps, rhythm and how your feet share the work, in plain words.'],
      ['plan', 'Suggests what’s next', 'Short activities matched to your week. You choose what to do.']]
      .map(([ic, t, s]) => `<div class="feature"><span class="ic">${icon(ic)}</span><div><b>${t}</b><p class="muted" style="margin:2px 0 0">${s}</p></div></div>`).join('')}
    <div class="banner info"><span class="ic">${icon('shield')}</span><div class="grow"><span>Seed is for everyday wellness. It doesn’t diagnose conditions or replace your doctor.</span></div></div>
    <div class="spacer"></div>${button('Continue', { action: 'onb-next' }, { block: true })}`);

  if (step === 2) {
    const err = state.ui.onbErr;
    const years = Array.from({ length: 41 }, (_, i) => 1945 + i);
    return shell(2, `
    ${headline('First,', 'a little about you')}
    <p class="muted" style="margin:0">We only ask what helps set sensible goals.</p>
    <form class="stack" style="gap:18px" data-form="about" novalidate>
      <div class="field"><label for="o-name">What should we call you?</label><input id="o-name" class="input" name="name" value="${esc(u.name)}" placeholder="For example, Khun Pat" autocomplete="given-name" ${err ? 'aria-invalid="true" aria-describedby="o-name-err"' : ''}>${err ? `<span id="o-name-err" class="err">Please enter a name so we know what to call you.</span>` : ''}</div>
      <div class="field"><label for="o-year">Year of birth <span class="muted" style="font-weight:400">(optional)</span></label><select id="o-year" class="input" name="birthYear"><option value="">Prefer not to say</option>${years.map((y) => `<option ${u.birthYear === y ? 'selected' : ''}>${y}</option>`).join('')}</select></div>
      <div class="field"><label for="o-height">Height in cm <span class="muted" style="font-weight:400">(optional)</span></label><input id="o-height" class="input" name="heightCm" inputmode="numeric" pattern="[0-9]*" value="${u.heightCm ?? ''}" placeholder="For example, 165"><span class="hint">Helps us estimate your stride length.</span></div>
      ${button('Continue', {}, { block: true, type: 'submit' })}
    </form>`);
  }

  if (step === 3) return shell(3, `
    ${headline('What do', 'you enjoy?')}
    <p class="muted" style="margin:0">Pick any. We’ll suggest activities that fit.</p>
    ${prefChips(u.prefs)}
    <div class="stack"><b id="goal-l">Daily step goal</b>
      <div class="chips" role="group" aria-labelledby="goal-l">${[[5000, 'Gentle'], [7000, 'Steady'], [9000, 'Active']].map(([g, l]) => `<button class="chip" aria-pressed="${u.stepGoal === g}" data-action="onb-goal" data-value="${g}"><span class="num">${g.toLocaleString('en-US')}</span> · ${l}</button>`).join('')}</div>
      <span class="foot-note">You can change this any time in your profile.</span></div>
    <div class="spacer"></div>${button('Continue', { action: 'onb-next' }, { block: true })}`);

  if (step === 4) return shell(4, `
    ${headline('Now,', 'connect your insoles')}
    ${pairPanel(state.ui.pair || 'intro', { onboarding: true })}`, { back: !['searching', 'calibrating'].includes(state.ui.pair) });

  return shell(5, `
    <div class="spacer"></div>
    <span class="pill good" style="align-self:flex-start">${icon('check', 16)}Both insoles connected</span>
    ${headline('You’re all set,', esc(u.name))}
    <p class="lede" style="font-size:var(--fs-lg)">Wear your insoles as usual. Your Today screen fills in as you walk, and your first weekly report arrives on Sunday.</p>
    <div class="spacer"></div>
    ${button('Go to Today', { action: 'onb-finish' }, { block: true })}`, { back: false });
}

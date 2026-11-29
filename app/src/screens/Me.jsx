import React, { useState } from 'react';
import { useStore } from '../store.jsx';
import { Screen, Row, Toggle, Button, Note, Chip, Segmented } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { membership, TODAY } from '../data/mock.js';
import { GoalStepper, PrivacyToggles, LangSwitch } from './Onboarding.jsx';
import { InsoleStatus } from './Today.jsx';
import { dayMonth, hm } from '../content.js';

export default function Me() {
  const { state, t, l, go } = useStore();
  const age = Number(TODAY.slice(0, 4)) - state.profile.birthYear;
  return (
    <Screen title={t('Me')}>
      <section className="card profile-card">
        <span className="avatar" aria-hidden="true">{state.profile.name.slice(0, 1)}</span>
        <div className="row-text"><b>{state.profile.name}</b><span>{t('{n} years · member since November 2026', { n: age })}</span></div>
      </section>
      <InsoleStatus />
      <section className="card card--list">
        <Row icon="target" title={t('Goals')} sub={t('{n} steps and {m} active minutes a day', { n: state.profile.stepGoal.toLocaleString('en-US'), m: state.profile.activeGoal })} onClick={() => go('goals')} />
        <Row icon="user" title={t('Profile')} sub={t('Name, birth year, height')} onClick={() => go('profile')} />
      </section>
      <section className="card card--list">
        <Row icon="shield" title={t('Privacy and sharing')} sub={t('What is collected and who sees it')} onClick={() => go('privacy')} />
        <Row icon="share" title={t('Share a report')} sub={t('A 4-week summary for your doctor')} onClick={() => go('report')} />
        <Row icon="bell" title={t('Notifications')} onClick={() => go('notifications')} />
      </section>
      <section className="card card--list">
        <Row icon="card" title={t('Membership')} sub={l(membership.plan)} onClick={() => go('membership')} />
        <Row icon="globe" title={t('Language')} sub={state.lang === 'th' ? 'ภาษาไทย' : 'English'} onClick={() => go('language')} />
        <Row icon="light" title={t('Appearance')} sub={t(state.theme === 'dark' ? 'Dark mode' : 'Light mode')} onClick={() => go('appearance')} />
        <Row icon="sliders" title={t('Prototype controls')} sub={t('Show other app states for the demo')} onClick={() => go('demo')} />
      </section>
    </Screen>
  );
}

export function Goals() {
  const { state, dispatch, t } = useStore();
  const a = state.profile.activeGoal;
  const set = (v) => dispatch({ type: 'profile', value: { activeGoal: Math.max(15, Math.min(120, v)) } });
  return (
    <Screen back="Me" title={t('Goals')}>
      <GoalStepper />
      <section className="card">
        <p className="card-title">{t('Active minutes a day')}</p>
        <div className="stepper">
          <button type="button" className="step-btn" onClick={() => set(a - 5)} aria-label={t('5 fewer minutes')}>−</button>
          <output className="big-num" aria-live="polite">{a}</output>
          <button type="button" className="step-btn" onClick={() => set(a + 5)} aria-label={t('5 more minutes')}>+</button>
        </div>
        <p className="meta">{t('Walking and exercises both count. 30 to 45 minutes most days is a good target.')}</p>
      </section>
      <Note>{t('Your Movement Score and plan update as soon as you change a goal.')}</Note>
    </Screen>
  );
}

export function Profile() {
  const { state, dispatch, t, back, notify } = useStore();
  const [f, setF] = useState({ name: state.profile.name, birthYear: String(state.profile.birthYear), heightCm: state.profile.heightCm });
  const [err, setErr] = useState({});
  const save = (e) => {
    e.preventDefault();
    const x = {};
    const y = Number(f.birthYear);
    if (!f.name.trim()) x.name = t('Enter the name you would like us to use.');
    if (!(y >= 1920 && y <= 2008)) x.birthYear = t('Enter a year between 1920 and 2008, for example 1960.');
    setErr(x);
    if (Object.keys(x).length) return;
    dispatch({ type: 'profile', value: { name: f.name.trim(), birthYear: y, heightCm: f.heightCm } });
    notify(t('Profile saved'));
    back();
  };
  return (
    <Screen back="Me" title={t('Profile')}>
      <form className="form" onSubmit={save} noValidate>
        <div className="field">
          <label htmlFor="p-name">{t('Name')}</label>
          <input id="p-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-invalid={!!err.name} aria-describedby={err.name ? 'p-name-err' : undefined} />
          {err.name && <p className="field-err" id="p-name-err">{err.name}</p>}
        </div>
        <div className="field">
          <label htmlFor="p-by">{t('Year you were born')}</label>
          <input id="p-by" inputMode="numeric" maxLength={4} value={f.birthYear} onChange={(e) => setF({ ...f, birthYear: e.target.value.replace(/\D/g, '') })} aria-invalid={!!err.birthYear} aria-describedby={err.birthYear ? 'p-by-err' : undefined} />
          {err.birthYear && <p className="field-err" id="p-by-err">{err.birthYear}</p>}
        </div>
        <div className="field">
          <label htmlFor="p-h">{t('Height in cm (optional)')}</label>
          <input id="p-h" inputMode="numeric" maxLength={3} value={f.heightCm} onChange={(e) => setF({ ...f, heightCm: e.target.value.replace(/\D/g, '') })} />
        </div>
        <button type="submit" className="btn btn--primary">{t('Save profile')}</button>
      </form>
    </Screen>
  );
}

export function Privacy() {
  const { t } = useStore();
  return (
    <Screen back="Me" title={t('Privacy and sharing')}>
      <p className="lead">{t('Seed only collects what the insoles measure. You decide who else sees it.')}</p>
      <section className="card">
        <p className="card-title">{t('What Seed collects')}</p>
        <ul className="plain-list">
          <li>{t('Steps, walking time and rhythm, from the motion sensors')}</li>
          <li>{t('Pressure at 4 points on each foot')}</li>
          <li>{t('Battery and connection status')}</li>
          <li>{t('Your name, birth year and goals')}</li>
        </ul>
        <p className="meta">{t('Seed never collects your location, contacts or health records.')}</p>
      </section>
      <PrivacyToggles />
      <Note icon="shield">{t('Your data is stored encrypted. You can ask for a copy of it, or for it to be deleted, at any time.')}</Note>
    </Screen>
  );
}

export function Notifications() {
  const { state, dispatch, t } = useStore();
  const set = (k) => (v) => dispatch({ type: 'prefs', value: { [k]: v } });
  return (
    <Screen back="Me" title={t('Notifications')}>
      <p className="lead">{t('Only what is useful. Seed never sends reminders about missed goals.')}</p>
      <div className="toggles">
        <Toggle id="n-weekly" label={t('Weekly summary')} sub={t('Sunday at 18:00')} checked={state.prefs.weekly} onChange={set('weekly')} />
        <Toggle id="n-conn" label={t('Insole problems')} sub={t('Low battery or a lost connection')} checked={state.prefs.connection} onChange={set('connection')} />
        <Toggle id="n-morning" label={t('Morning plan')} sub={t('Today’s activities at 07:30')} checked={state.prefs.morning} onChange={set('morning')} />
        <Toggle id="n-move" label={t('Gentle nudge to move')} sub={t('After 2 hours sitting, between 09:00 and 18:00')} checked={state.prefs.reminders} onChange={set('reminders')} />
      </div>
    </Screen>
  );
}

export function Report() {
  const { state, t, num, history, notify, go } = useStore();
  // Days without a reading (balance while one insole is off) are left out, not counted as 0
  const avg = (k) => { const v = history.map((d) => d[k]).filter((x) => x != null); return v.reduce((a, b) => a + b, 0) / v.length; };
  const first = history.slice(0, 7), last = history.slice(-7);
  const sc = (w) => Math.round(w.reduce((a, d) => a + d.score.total, 0) / w.length);
  const lines = [
    t('Seed movement report, {from} to {to}', { from: dayMonth(history[0].date, state.lang), to: dayMonth(history[history.length - 1].date, state.lang) }),
    t('Average steps a day: {n}', { n: num(avg('steps')) }),
    t('Average walking time a day: {m}', { m: hm(Math.round(avg('walkMin')), t) }),
    t('Movement Score: {a} in week 1, {b} in week 4', { a: sc(first), b: sc(last) }),
    t('Left–right balance: {l}% left on average', { l: Math.round(avg('leftShare')) }),
    t('Foot posture: right foot leans slightly to its outer edge for 3 weeks (estimated)'),
    t('Measured by Seed smart insoles. A wellness summary, not a diagnosis.'),
  ];
  const copy = async () => {
    try { await navigator.clipboard.writeText(lines.join('\n')); notify(t('Report copied. Paste it into a message or email.')); }
    catch { notify(t('Copy is blocked here. Select the text and copy it.')); }
  };
  if (!state.privacy.reports) {
    return (
      <Screen back="Back" title={t('Share a report')}>
        <section className="card">
          <p className="card-title">{t('Reports are turned off')}</p>
          <p>{t('Turn on “Let me create reports to share” in Privacy and sharing to make one.')}</p>
          <Button onClick={() => go('privacy')}>{t('Open privacy settings')}</Button>
        </section>
      </Screen>
    );
  }
  return (
    <Screen back="Back" title={t('Share a report')}>
      <p className="lead">{t('A 4-week summary you can show or send to your doctor or physiotherapist.')}</p>
      <section className="card report">
        <p className="label"><Icon name="doc" size={16} /> {lines[0]}</p>
        <ul className="plain-list">{lines.slice(1, -1).map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="meta">{lines[lines.length - 1]}</p>
      </section>
      <Button icon="copy" onClick={copy}>{t('Copy report')}</Button>
      <Note icon="shield">{t('You send it yourself. Seed does not share your data with any clinic or hospital.')}</Note>
    </Screen>
  );
}

export function Membership() {
  const { state, t, l } = useStore();
  return (
    <Screen back="Me" title={t('Membership')}>
      <section className="card">
        <div className="part-head"><p className="card-title">{l(membership.plan)}</p><Chip tone="good">{t('Current')}</Chip></div>
        <p className="meta">{t('Since {a} · renews {b}', { a: dayMonth(membership.since, state.lang) + ' 2026', b: dayMonth(membership.renews, state.lang) + ' 2027' })}</p>
        <ul className="check-list">
          {membership.includes.map((x, i) => <li key={i}><Icon name="check" size={18} />{l(x)}</li>)}
        </ul>
      </section>
      <Note>{t('Your insoles are part of the membership. When they wear out, new ones are sent automatically.')}</Note>
    </Screen>
  );
}

export function Language() {
  const { t } = useStore();
  return (
    <Screen back="Me" title={t('Language')}>
      <p className="lead">{t('Choose the language for the whole app.')}</p>
      <LangSwitch />
    </Screen>
  );
}

export function Appearance() {
  const { state, dispatch, t } = useStore();
  return (
    <Screen back="Me" title={t('Appearance')}>
      <p className="lead">{t('Light mode shows dark text on a light background. Dark mode swaps them, which is easier on the eyes at night.')}</p>
      <Segmented label={t('Appearance')} value={state.theme} onChange={(v) => dispatch({ type: 'set', value: { theme: v } })}
        options={[['light', t('Light mode')], ['dark', t('Dark mode')]]} />
    </Screen>
  );
}

export function Demo() {
  const { state, dispatch, t, notify } = useStore();
  const d = state.demo;
  const set = (v) => dispatch({ type: 'demo', value: v });
  return (
    <Screen back="Me" title={t('Prototype controls')}>
      <p className="lead">{t('These switches show how the app handles other situations. They are not part of the real app.')}</p>
      <section className="card">
        <p className="card-title">{t('Right insole')}</p>
        <Segmented label={t('Right insole')} value={d.right} onChange={(v) => set({ right: v })}
          options={[['connected', t('Connected')], ['low', t('Battery low')], ['off', t('Not connected')]]} />
      </section>
      <div className="toggles">
        <Toggle id="d-first" label={t('First day, not enough data')} checked={d.firstDay} onChange={(v) => set({ firstDay: v })} />
        <Toggle id="d-sync" label={t('Sync failed')} checked={d.syncError} onChange={(v) => set({ syncError: v })} />
        <Toggle id="d-change" label={t('Walking changed after basketball')} checked={d.change}
          onChange={(v) => { set({ change: v }); dispatch({ type: 'set', value: { feel: null } }); }} />
      </div>
      <div className="btn-stack">
        <Button kind="secondary" icon="restart" onClick={() => { dispatch({ type: 'set', value: { done: [], added: [] } }); notify(t('Today’s activities cleared')); }}>{t('Clear today’s activities')}</Button>
        <Button kind="secondary" icon="restart" onClick={() => dispatch({ type: 'reset' })}>{t('Restart setup')}</Button>
      </div>
    </Screen>
  );
}

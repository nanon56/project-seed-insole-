import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { Button, Chip, Foot, Note, Toggle, Segmented } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { sensors, useStepCount } from '../sensors/index.js';
import { SIDES } from '../sensors/contract.js';

const INTERESTS = [
  ['walking', 'Walking'], ['yoga', 'Yoga'], ['dancing', 'Dancing'], ['golf', 'Golf'],
  ['swimming', 'Swimming'], ['gym', 'Gym and weights'], ['travel', 'Travel'], ['gardening', 'Gardening'],
];

export function LangSwitch() {
  const { state, dispatch, t } = useStore();
  return (
    <Segmented label={t('Language')} value={state.lang} onChange={(v) => dispatch({ type: 'set', value: { lang: v } })}
      options={[['en', 'English'], ['th', 'ภาษาไทย']]} />
  );
}

// Searches for both insoles. Real Bluetooth needs a tap per insole to open the browser's chooser.
export function Pairing({ onDone, onLater }) {
  const { t, insoles, connect: link } = useStore();
  const [failed, setFailed] = useState(false);
  const connect = (side) => { setFailed(false); link(side).catch(() => setFailed(true)); };
  useLayoutEffect(() => { if (!sensors.needsTap) SIDES.forEach(connect); }, []);
  const found = { left: insoles.left.link === 'connected', right: insoles.right.link === 'connected' };
  const both = found.left && found.right;
  return (
    <>
      <p className="lead">{t('Put both insoles in your shoes and keep them near your phone. Tap each heel twice to wake it.')}</p>
      <div className="pair-art">
        {['left', 'right'].map((side) => (
          <figure key={side}>
            <Foot side={side} size={70} dashed={!found[side]} tone={found[side] ? 'accent' : 'muted'} />
            {sensors.needsTap && !found[side]
              ? <Button kind="secondary" disabled={insoles[side].link === 'connecting'} onClick={() => connect(side)}>{t(side === 'left' ? 'Find left' : 'Find right')}</Button>
              : <Chip tone={found[side] ? 'good' : 'off'}>{t(found[side] ? (side === 'left' ? 'Left found' : 'Right found') : 'Looking…')}</Chip>}
          </figure>
        ))}
      </div>
      {failed && <p className="meta center" role="alert">{t('Couldn’t connect. Wake the insole and try again.')}</p>}
      <Note icon="shield">{t('Seed only reads movement and pressure from your insoles. You choose who sees it.')}</Note>
      <div className="btn-stack push">
        <Button disabled={!both} onClick={onDone}>{both ? t('Continue') : t('Looking for your insoles…')}</Button>
        {onLater && <button type="button" className="link center" onClick={onLater}>{t('Pair later and explore with sample data')}</button>}
      </div>
    </>
  );
}

export function PairScreen() {
  const { t, back, notify } = useStore();
  return (
    <div className="screen">
      <header className="screen-head">
        <button type="button" className="back" onClick={back}><Icon name="back" size={20} />{t('Back')}</button>
        <h1 className="screen-title">{t('Pair your insoles')}</h1>
      </header>
      <div className="stack grow"><Pairing onDone={() => { notify(t('Both insoles paired')); back(); }} /></div>
    </div>
  );
}

function Calibrate({ onDone }) {
  const { t } = useStore();
  const [phase, setPhase] = useState('ready'); // ready, walking, done
  const finish = useRef(null);
  const counted = useStepCount(phase === 'walking');
  const steps = phase === 'done' ? 20 : phase === 'walking' ? Math.min(counted, 20) : null;
  const start = () => { finish.current = sensors.startCalibration(); setPhase('walking'); };
  useEffect(() => {
    if (phase !== 'walking' || counted < 20) return;
    // TODO: tell the user when a sensor barely moved; it is likely broken or not under the foot
    const flat = finish.current();
    if (flat.length) console.warn('[sensors] barely changed during calibration:', flat);
    setPhase('done');
  }, [phase, counted]);
  return (
    <>
      <p className="lead">{t('Walk 20 steps at your normal pace, in a straight line. This teaches Seed how you usually walk.')}</p>
      <section className="card center-col">
        <p className="big-num">{steps ?? 0}<span className="of">/20</span></p>
        <div className="progress-line"><span style={{ width: `${((steps ?? 0) / 20) * 100}%` }} /></div>
        <p className="meta">{steps == null ? t('Ready when you are') : steps < 20 ? t('Keep walking…') : t('Done. Your walking pattern is saved.')}</p>
      </section>
      <div className="btn-stack push">
        {steps === 20
          ? <Button onClick={onDone}>{t('Continue')}</Button>
          : <Button disabled={steps != null} onClick={start}>{steps == null ? t('Start walking') : t('Counting steps…')}</Button>}
      </div>
    </>
  );
}

export default function Onboarding() {
  const { state, dispatch, t, tab } = useStore();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ name: '', birthYear: '', heightCm: '' });
  const [errors, setErrors] = useState({});
  const p = state.profile;
  const next = () => setStep((s) => s + 1);
  const finish = (sample) => {
    if (sample) dispatch({ type: 'profile', value: { name: 'Pat' } });
    dispatch({ type: 'set', value: { onboarded: true } });
    tab('today');
  };

  const saveProfile = (e) => {
    e.preventDefault();
    const err = {};
    const y = Number(form.birthYear);
    if (!form.name.trim()) err.name = t('Enter the name you would like us to use.');
    if (!(y >= 1920 && y <= 2008)) err.birthYear = t('Enter a year between 1920 and 2008, for example 1960.');
    setErrors(err);
    if (Object.keys(err).length) return;
    dispatch({ type: 'profile', value: { name: form.name.trim(), birthYear: y, heightCm: form.heightCm } });
    next();
  };

  const TITLES = ['', 'What Seed does', 'About you', 'What you enjoy', 'Your privacy', 'Pair your insoles', 'A short calibration walk'];

  if (step === 0) {
    return (
      <div className="screen onboard welcome">
        <div className="brand"><span className="brand-mark"><Icon name="insole" size={26} /></span>Seed</div>
        <h1 className="welcome-title">{t('Smart insoles that show how you walk')}</h1>
        <p className="lead">{t('Seed measures every step through sensors in your shoes, explains it in plain words and suggests what to do next, so you stay active and independent for longer.')}</p>
        <LangSwitch />
        <div className="btn-stack push">
          <Button onClick={next}>{t('Set up my insoles')}</Button>
          <Button kind="secondary" onClick={() => finish(true)}>{t('Explore with sample data')}</Button>
        </div>
      </div>
    );
  }

  if (step === 7) {
    return (
      <div className="screen onboard">
        <section className="card done-hero">
          <span className="done-mark"><Icon name="check" size={40} /></span>
          <h1 className="screen-title">{t('You’re set, {name}', { name: p.name })}</h1>
          <p>{t('Both insoles are paired and calibrated. Your goal is {n} steps a day. You can change it any time in Me.', { n: p.stepGoal.toLocaleString('en-US') })}</p>
        </section>
        <div className="btn-stack push"><Button onClick={() => finish(false)}>{t('Go to Today')}</Button></div>
      </div>
    );
  }

  return (
    <div className="screen onboard">
      <header className="screen-head">
        <button type="button" className="back" onClick={() => setStep(step - 1)}><Icon name="back" size={20} />{t('Back')}</button>
        <div className="progress" role="progressbar" aria-valuemin={1} aria-valuemax={6} aria-valuenow={step} aria-label={t('Step {n} of {m}', { n: step, m: 6 })}>
          {[1, 2, 3, 4, 5, 6].map((i) => <i key={i} className={i <= step ? 'on' : ''} />)}
        </div>
        <p className="meta">{t('Step {n} of {m}', { n: step, m: 6 })}</p>
        <h1 className="screen-title">{t(TITLES[step])}</h1>
      </header>
      <div className="stack grow">
        {step === 1 && (
          <>
            {[
              ['sensor', 'Measures how you walk', 'Four pressure points and a motion sensor in each insole record your steps, rhythm and balance.'],
              ['insights', 'Explains it in plain words', 'A daily Movement Score and short insights show what changed and why it matters.'],
              ['activity', 'Suggests what to do next', 'Short walks and exercises picked for what your insoles noticed, never more than you can do.'],
            ].map(([icon, title, body]) => (
              <div key={icon} className="feature">
                <span className="metric-icon"><Icon name={icon} size={22} /></span>
                <div><p className="card-title">{t(title)}</p><p>{t(body)}</p></div>
              </div>
            ))}
            <Note icon="shield">{t('Seed is a wellness guide. It does not diagnose medical conditions.')}</Note>
            <div className="btn-stack push"><Button onClick={next}>{t('Continue')}</Button></div>
          </>
        )}

        {step === 2 && (
          <form className="form" onSubmit={saveProfile} noValidate>
            <div className="field">
              <label htmlFor="name">{t('What should we call you?')}</label>
              <input id="name" autoComplete="given-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-err' : undefined} />
              {errors.name && <p className="field-err" id="name-err">{errors.name}</p>}
            </div>
            <div className="field">
              <label htmlFor="by">{t('Year you were born')}</label>
              <input id="by" inputMode="numeric" maxLength={4} value={form.birthYear} onChange={(e) => setForm({ ...form, birthYear: e.target.value.replace(/\D/g, '') })}
                aria-invalid={!!errors.birthYear} aria-describedby={errors.birthYear ? 'by-err' : 'by-help'} />
              <p className="field-help" id="by-help">{t('Used to compare you with typical walking for your age.')}</p>
              {errors.birthYear && <p className="field-err" id="by-err">{errors.birthYear}</p>}
            </div>
            <div className="field">
              <label htmlFor="h">{t('Height in cm (optional)')}</label>
              <input id="h" inputMode="numeric" maxLength={3} value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: e.target.value.replace(/\D/g, '') })} aria-describedby="h-help" />
              <p className="field-help" id="h-help">{t('Makes distance estimates more accurate.')}</p>
            </div>
            <div className="btn-stack push"><button type="submit" className="btn btn--primary">{t('Continue')}</button></div>
          </form>
        )}

        {step === 3 && (
          <>
            <p className="lead">{t('Pick anything you do. We use it to suggest activities you will enjoy.')}</p>
            <div className="chips" role="group" aria-label={t('Activities you enjoy')}>
              {INTERESTS.map(([id, label]) => {
                const on = p.interests.includes(id);
                return (
                  <button key={id} type="button" aria-pressed={on} className={`pick ${on ? 'on' : ''}`}
                    onClick={() => dispatch({ type: 'profile', value: { interests: on ? p.interests.filter((x) => x !== id) : [...p.interests, id] } })}>
                    {on && <Icon name="check" size={16} />}{t(label)}
                  </button>
                );
              })}
            </div>
            <GoalStepper />
            <div className="btn-stack push"><Button onClick={next}>{t('Continue')}</Button></div>
          </>
        )}

        {step === 4 && (
          <>
            <p className="lead">{t('Your movement data stays yours. Choose what Seed may do with it. You can change these any time.')}</p>
            <PrivacyToggles />
            <div className="btn-stack push"><Button onClick={next}>{t('Continue')}</Button></div>
          </>
        )}

        {step === 5 && <Pairing onDone={next} onLater={() => finish(true)} />}
        {step === 6 && <Calibrate onDone={next} />}
      </div>
    </div>
  );
}

export function GoalStepper() {
  const { state, dispatch, t } = useStore();
  const g = state.profile.stepGoal;
  const set = (v) => dispatch({ type: 'profile', value: { stepGoal: Math.max(3000, Math.min(15000, v)) } });
  return (
    <section className="card">
      <p className="card-title">{t('Daily step goal')}</p>
      <div className="stepper">
        <button type="button" className="step-btn" onClick={() => set(g - 500)} aria-label={t('500 fewer steps')}>−</button>
        <output className="big-num" aria-live="polite">{g.toLocaleString('en-US')}</output>
        <button type="button" className="step-btn" onClick={() => set(g + 500)} aria-label={t('500 more steps')}>+</button>
      </div>
      <p className="meta">{t('7,000 suits most active adults. Start lower if you are getting back into walking.')}</p>
    </section>
  );
}

export function PrivacyToggles() {
  const { state, dispatch, t } = useStore();
  const set = (k) => (v) => dispatch({ type: 'privacy', value: { [k]: v } });
  return (
    <div className="toggles">
      <Toggle id="pv-reports" label={t('Let me create reports to share')} sub={t('You send each report yourself. Nothing is sent automatically.')} checked={state.privacy.reports} onChange={set('reports')} />
      <Toggle id="pv-research" label={t('Help improve Seed')} sub={t('Share anonymous walking data to improve the sensors. No name or birth year.')} checked={state.privacy.research} onChange={set('research')} />
      <Toggle id="pv-family" label={t('Weekly summary to a family member')} sub={t('Steps and score only, never locations.')} checked={state.privacy.family} onChange={set('family')} />
    </div>
  );
}

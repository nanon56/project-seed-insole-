import React from 'react';
import { useStore } from '../store.jsx';
import { Screen, Card, Chip, Button, Note, Tag, Segmented, Foot } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { todayExtra } from '../data/mock.js';

// Share of each step (%) to area shading, as on the Insoles screen
const areaLoad = (p) => Object.fromEntries(Object.entries(p).map(([k, x]) => [k, x * 2.5]));

const avg = (a) => Math.round(a.reduce((x, y) => x + y, 0) / a.length);

// The usual week (the 7 days before today) against today
function useCompare() {
  const { history, today } = useStore();
  const week = history.slice(-8, -1);
  const usual = (k) => avg(week.map((d) => d[k]));
  return [
    today.leftShare != null && { id: 'weight', label: 'Weight on your right foot', tag: 'measured', unit: '%', was: 100 - usual('leftShare'), now: 100 - today.leftShare },
    today.leftShare != null && { id: 'heel', label: 'Right heel share of each step', tag: 'measured', unit: '%', was: todayExtra.pressure.right.heel, now: today.pressure.right.heel },
    { id: 'evenness', label: 'Step evenness', tag: 'estimated', unit: '', was: usual('evenness'), now: today.evenness },
    { id: 'rhythm', label: 'Walking rhythm, steps / min', tag: 'measured', unit: '', was: usual('rhythm'), now: today.rhythm },
  ].filter(Boolean);
}

const fmt = (r, n) => `${n}${r.unit}`;

const FEEL = { fine: 'Feels fine', sore: 'A little sore', pain: 'Painful or swollen' };

// Today card: shows that walking changed after a sport, opens the full check
export function ChangeCard() {
  const { state, t, l, go, change, today } = useStore();
  const text = today.leftShare != null
    ? t('You’re putting more weight on your left foot, and your right heel lands more softly.')
    : t('Your steps are slower and less even than in your usual week.');
  return (
    <Card className="card--warn" onClick={() => go('change')} label={t('Your walking changed after {sport}', { sport: l(change.activity) })}>
      <Chip tone="warn">{t('Walking changed')}</Chip>
      <p className="card-title">{t('Your walking changed after {sport}', { sport: l(change.activity) })}</p>
      <p>{text}</p>
      {state.feel
        ? <p className="meta">{t('You said: {feel}', { feel: t(FEEL[state.feel]) })}</p>
        : <p>{t('How does your right foot and leg feel?')}</p>}
      <span className="link-ish">{t(state.feel ? 'See what changed' : 'Tell Seed')}<Icon name="next" size={16} /></span>
    </Card>
  );
}

// Replaces today's plan while the leg is sore or painful
export function HoldCard() {
  const { state, t, go } = useStore();
  return (
    <section className="card card--warn">
      <Chip tone="warn">{t('Plan on hold')}</Chip>
      <p className="card-title">{t('Rest your leg today')}</p>
      <p>{state.feel === 'pain'
        ? t('Today’s plan is paused. Please see a doctor or physiotherapist before your next long walk or game.')
        : t('Today’s plan is paused. Short, easy walks are fine if they don’t hurt.')}</p>
      <Button kind="secondary" onClick={() => go('change')}>{t('See what changed')}</Button>
    </section>
  );
}

export default function WalkingChange() {
  const { state, dispatch, t, l, go, change, today } = useStore();
  const rows = useCompare();
  const both = today.leftShare != null;
  return (
    <Screen back="Back" title={t('Your walking changed')}>
      <p className="lead">{t('After {sport} on {day} at {time} ({m} min), your insoles noticed a change in how you walk.', {
        sport: l(change.activity), day: t(change.day), time: change.time, m: change.minutes })}</p>

      <section className="card">
        <p className="card-title">{t('What changed')}</p>
        <table className="compare-table">
          <thead><tr><th>{t('Measure')}</th><th>{t('Usual week')}</th><th>{t('Today')}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <th>{t(r.label)}<Tag kind={r.tag} /></th>
                <td>{fmt(r, r.was)}</td>
                <td><b>{fmt(r, r.now)}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!both && <p className="meta">{t('Weight and heel readings return when both insoles connect.')}</p>}
      </section>

      {both && (
        <section className="card">
          <p className="card-title">{t('Your right foot')}</p>
          <div className="feet">
            <figure><Foot side="right" size={104} map={{ on: true, load: areaLoad(todayExtra.pressure.right) }} tone="ink" /><figcaption>{t('Usual week')}</figcaption></figure>
            <figure><Foot side="right" size={104} map={{ on: true, load: areaLoad(today.pressure.right) }} /><figcaption>{t('Today')}</figcaption></figure>
          </div>
          <p>{t('Less weight on the heel, more on the outer arch and ball.')}</p>
        </section>
      )}

      <section className="card">
        <p className="card-title">{t('What this can mean')}</p>
        <p>{t('People often walk like this to protect a sore foot, ankle or knee. Seed can’t tell what caused it or whether you are hurt.')}</p>
      </section>

      <section className="card">
        <p className="card-title">{t('How does your right foot and leg feel?')}</p>
        <Segmented label={t('How does your right foot and leg feel?')} value={state.feel} onChange={(v) => dispatch({ type: 'set', value: { feel: v } })}
          options={Object.entries(FEEL).map(([k, v]) => [k, t(v)])} />
        {state.feel === 'fine' && <p>{t('Good to hear. Seed will keep an eye on it. If your walking hasn’t settled in 3 days, Seed will ask again.')}</p>}
        {state.feel === 'sore' && <p>{t('Take it easy today. Today’s plan is paused, and short, easy walks are fine if they don’t hurt. If it isn’t better in a few days, see a doctor or physiotherapist.')}</p>}
        {state.feel === 'pain' && (
          <>
            <p>{t('Please see a doctor or physiotherapist before your next long walk or game. If you can’t put weight on it, get help today.')}</p>
            <Button icon="share" onClick={() => go('report')}>{t('Send a report to your doctor')}</Button>
          </>
        )}
      </section>

      <Note>{t('Wellness guide, not a medical assessment. Seed doesn’t diagnose injuries.')}</Note>
    </Screen>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import { Screen, Button, Chip, Steps, Note, Row, Ring } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { activities } from '../data/mock.js';
import { TYPE, TYPE_ICON, INTENSITY, PART, todaysPlan, whyText, byId } from '../content.js';
import { HoldCard } from './Body.jsx';

const Meta = ({ a }) => {
  const { t } = useStore();
  return <p className="meta-row"><span>{t(TYPE[a.type])}</span><span>{t('{m} min', { m: a.minutes })}</span><span>{t(INTENSITY[a.intensity])}</span></p>;
};

export default function Activities() {
  const { state, t, l, go, today, goals, score, onHold } = useStore();
  const plan = todaysPlan(score, today, goals, state.added);
  const firstOpen = plan.find((a) => !state.done.includes(a.id));
  const done = plan.filter((a) => state.done.includes(a.id)).length;

  return (
    <Screen title={t('Activities')}>
      <p className="lead">{t('Picked from what your insoles noticed this week. Do what feels right; there is no streak to lose.')}</p>
      <section className="card card--list">
        <Row icon="history" title={t('History')} sub={t('Your day, week and month')} onClick={() => go('history')} />
      </section>
      <h2 className="section-title">{t('Today’s plan')} {!onHold && <span className="meta">{t('{d} of {n} done', { d: done, n: plan.length })}</span>}</h2>
      {onHold && <HoldCard />}
      {!onHold && plan.map((a) => {
        const isDone = state.done.includes(a.id);
        return (
          <section key={a.id} className={`card ${isDone ? 'card--done' : ''}`}>
            <div className="plan-head"><Meta a={a} />{isDone && <Chip tone="good">{t('Done')}</Chip>}</div>
            <p className="card-title">{l(a.title)}</p>
            <p>{whyText(a, today, goals, l, (n) => n.toLocaleString('en-US'))}</p>
            {!isDone && (
              <div className="btn-row">
                {a === firstOpen
                  ? <Button onClick={() => go('session', { id: a.id })}>{t('Start activity')}</Button>
                  : <Button kind="secondary" onClick={() => go('session', { id: a.id })}>{t('Start activity')}</Button>}
                <Button kind="secondary" onClick={() => go('activity', { id: a.id })}>{t('See steps')}</Button>
              </div>
            )}
          </section>
        );
      })}

      <h2 className="section-title">{t('All activities')}</h2>
      <section className="card card--list">
        {activities.map((a) => (
          <Row key={a.id} icon={TYPE_ICON[a.type]} title={l(a.title)}
            sub={`${t(TYPE[a.type])} · ${t('{m} min', { m: a.minutes })} · ${t('helps {part}', { part: t(PART[a.raises]).toLowerCase() })}`}
            onClick={() => go('activity', { id: a.id })} />
        ))}
      </section>
    </Screen>
  );
}

export function ActivityDetail({ id }) {
  const { state, dispatch, t, l, num, go, back, today, goals, notify, score } = useStore();
  const a = byId(id);
  const isDone = state.done.includes(id);
  const inPlan = todaysPlan(score, today, goals, state.added).some((x) => x.id === id);
  const markDone = () => { dispatch({ type: 'done', id }); go('done', { id, before: score.total }); };

  return (
    <Screen back="Back" title={l(a.title)}>
      <div className="facts">
        <div><b>{t('{m} min', { m: a.minutes })}</b><span>{t('Duration')}</span></div>
        <div><b>{t(INTENSITY[a.intensity])}</b><span>{t('Intensity')}</span></div>
        <div><b>{t(TYPE[a.type])}</b><span>{t('Type')}</span></div>
      </div>
      <section className="card">
        <p className="card-title">{t('Why this, today')}</p>
        <p>{whyText(a, today, goals, l, num)}</p>
        <p className="meta">{t('Helps your {part} score', { part: t(PART[a.raises]).toLowerCase() })}</p>
      </section>
      <section className="card">
        <p className="card-title">{t('How to do it')}</p>
        <Steps items={a.steps} />
      </section>
      <Note>{l(a.safety)}</Note>
      {isDone ? (
        <Chip tone="good">{t('Done today')}</Chip>
      ) : (
        <div className="btn-stack">
          <Button icon="play" onClick={() => go('session', { id })}>{t('Start activity')}</Button>
          <Button kind="secondary" icon="check" onClick={markDone}>{t('Mark as done')}</Button>
          {inPlan
            ? <button type="button" className="link center" onClick={() => { notify(t('Moved to tomorrow')); back(); }}>{t('Not today')}</button>
            : <button type="button" className="link center" onClick={() => { dispatch({ type: 'add', id }); notify(t('Added to today’s plan')); }}>{t('Add to today’s plan')}</button>}
        </div>
      )}
    </Screen>
  );
}

export function Session({ id }) {
  const { dispatch, t, l, replace, score } = useStore();
  const a = byId(id);
  const total = a.minutes * 60;
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(true);
  const timer = useRef();

  useEffect(() => {
    if (!running) return;
    timer.current = setInterval(() => setLeft((s) => Math.max(s - 1, 0)), 1000);
    return () => clearInterval(timer.current);
  }, [running]);

  const step = Math.min(Math.floor(((total - left) / total) * a.steps.length), a.steps.length - 1);
  const finish = () => { dispatch({ type: 'done', id }); replace('done', { id, before: score.total }); };
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

  return (
    <Screen back="Stop" title={l(a.title)}>
      <section className="card session">
        <Ring value={total - left} max={total} size={188} stroke={14}>
          <b className="ring-big" aria-live="off">{mm}</b><small>{running ? t('remaining') : t('Paused')}</small>
        </Ring>
        <p className="label">{t('Step {n} of {m}', { n: step + 1, m: a.steps.length })}</p>
        <p className="session-step">{l(a.steps[step])}</p>
      </section>
      <div className="btn-stack">
        <Button icon="check" onClick={finish}>{t('Finish and save')}</Button>
        <Button kind="secondary" icon={running ? 'pause' : 'play'} onClick={() => setRunning(!running)}>{running ? t('Pause') : t('Resume')}</Button>
      </div>
      <Note>{l(a.safety)}</Note>
    </Screen>
  );
}

export function Done({ id, before }) {
  const { t, l, tab, go, score, today, goals } = useStore();
  const a = byId(id);
  const up = score.total - before;
  return (
    <Screen>
      <section className="card done-hero">
        <span className="done-mark"><Icon name="check" size={40} /></span>
        <h1 className="screen-title">{t('{name} done', { name: l(a.title) })}</h1>
        <p>{t('{m} active minutes added to today.', { m: a.effect.activeMin })}</p>
      </section>
      <section className="card">
        <div className="before-after">
          <div><span className="label">{t('Score before')}</span><b>{before}</b></div>
          <Icon name="next" size={22} />
          <div><span className="label">{t('Score now')}</span><b>{score.total}</b></div>
        </div>
        <p>{up > 0 ? t('Up {n} points today.', { n: up }) : t('Exercises like this show up in your score over the next weeks, as your walking changes.')}</p>
      </section>
      <section className="card ring-row">
        <Ring value={today.steps} max={goals.steps} size={108} stroke={10}>
          <b>{Math.round((today.steps / goals.steps) * 100)}%</b><small>{t('of step goal')}</small>
        </Ring>
        <p>{today.steps >= goals.steps ? t('You reached today’s step goal.') : t('{n} steps to go today.', { n: (goals.steps - today.steps).toLocaleString('en-US') })}</p>
      </section>
      <div className="btn-stack">
        <Button onClick={() => tab('today')}>{t('Back to Today')}</Button>
        <Button kind="secondary" onClick={() => { tab('activities'); go('history'); }}>{t('See my progress')}</Button>
      </div>
    </Screen>
  );
}

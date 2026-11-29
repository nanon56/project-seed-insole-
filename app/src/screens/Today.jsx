import React, { useEffect, useState } from 'react';
import { useStore } from '../store.jsx';
import { Card, Chip, Ring, Button, Skeleton, Tag } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { PART, ZONE, TYPE, INTENSITY, todaysPlan, whyText, hm, dayMonth } from '../content.js';
import { zoneOf, lowestPart } from '../data/score.js';
import { ChangeCard, HoldCard } from './Body.jsx';

export function InsoleStatus() {
  const { insoles: { left: L, right: R }, t, tab } = useStore();
  const low = (s) => s.battery != null && s.battery < 20;
  const [tone, text] = L.link !== 'connected' ? ['bad', 'Left insole not connected']
    : R.link !== 'connected' ? ['bad', 'Right insole not connected']
    : low(L) ? ['warn', 'Left insole battery low']
    : low(R) ? ['warn', 'Right insole battery low'] : ['good', 'Both insoles connected'];
  return (
    <button type="button" className="status-btn" onClick={() => tab('insoles')}>
      <Chip tone={tone}>{t(text)}</Chip>
    </button>
  );
}

export default function Today() {
  const { state, dispatch, t, l, num, go, today, goals, score, todayDate, change, onHold } = useStore();
  const [syncing, setSyncing] = useState(true);
  useEffect(() => { const id = setTimeout(() => setSyncing(false), 900); return () => clearTimeout(id); }, []);

  const retry = () => {
    setSyncing(true);
    setTimeout(() => { setSyncing(false); dispatch({ type: 'demo', value: { syncError: false } }); }, 1200);
  };

  const zone = zoneOf(score.total);
  const low = lowestPart(score.parts);
  const plan = todaysPlan(score, today, goals, state.added);
  const next = plan.find((a) => !state.done.includes(a.id));

  return (
    <div className="screen">
      <header className="hello">
        <p className="meta">{t('Sunday')} {dayMonth(todayDate, state.lang)}</p>
        <h1 className="screen-title">{t('Good afternoon, {name}', { name: state.profile.name })}</h1>
        <InsoleStatus />
      </header>

      <div className="stack">
        {state.demo.syncError && !syncing && (
          <section className="card card--alert" role="alert">
            <p className="card-title">{t('Couldn’t sync your insoles')}</p>
            <p>{t('Showing data from 08:12. Check that Bluetooth is on and the insoles are nearby.')}</p>
            <Button kind="secondary" icon="sync" onClick={retry}>{t('Try again')}</Button>
          </section>
        )}

        {syncing ? (
          <>
            <p className="meta syncing"><Icon name="sync" size={16} />{t('Syncing your insoles…')}</p>
            <Skeleton h={168} /><Skeleton h={190} /><Skeleton h={120} />
          </>
        ) : state.demo.firstDay ? (
          <>
            <section className="card">
              <p className="card-title">{t('Your first day with Seed')}</p>
              <p>{t('Walk as you normally would. Your Movement Score and first insights appear after about 2 hours of walking.')}</p>
              <div className="progress-line"><span style={{ width: '35%' }} /></div>
              <p className="meta">{t('{n} of about 2 hours collected', { n: hm(42, t) })}</p>
            </section>
            <section className="card">
              <p className="card-title">{t('While you wait')}</p>
              <p>{t('Check that both insoles sit flat in your shoes, heel to the back.')}</p>
              <Button kind="secondary" onClick={() => go('sensors')}>{t('Check my sensors')}</Button>
            </section>
          </>
        ) : (
          <>
            <Card onClick={() => go('score')} label={t('Movement Score {n}, see details', { n: score.total })}>
              <div className="score-head">
                <div>
                  <p className="label">{t('Movement Score')}</p>
                  <p className="big-num">{score.total}<span className="of">/100</span></p>
                </div>
                <span className={`zone zone--${zone}`}><Icon name={zone === 'green' ? 'check' : 'target'} size={16} />{t(ZONE[zone])}</span>
              </div>
              <div className="parts-mini">
                {Object.entries(score.parts).map(([k, v]) => (
                  <div key={k} className={k === low ? 'is-low' : ''}>
                    <span className="parts-name">{t(PART[k])}</span>
                    <span className="meter"><span style={{ width: `${v ?? 0}%` }} /></span>
                    <span className="parts-val">{v ?? '–'}</span>
                  </div>
                ))}
              </div>
              <p className="meta">
                {score.parts.balance == null
                  ? t('Balance is left out until both insoles connect.')
                  : t('Room to grow: {part}', { part: t(PART[low]) })}
              </p>
            </Card>

            <section className="card">
              <p className="label">{t('Today’s activity')}</p>
              <div className="ring-row">
                <Ring value={today.steps} max={goals.steps}>
                  <b>{num(today.steps)}</b>
                  <small>{t('of {n} steps', { n: num(goals.steps) })}</small>
                </Ring>
                <dl className="kv">
                  <div><dt>{t('Walking')}</dt><dd>{hm(today.walkMin, t)}</dd></div>
                  <div><dt>{t('Active')}</dt><dd>{t('{n} of {g} min', { n: today.activeMin, g: goals.activeMin })}</dd></div>
                  <div><dt>{t('Left · right')}</dt><dd>{today.leftShare == null ? t('Paused') : `${today.leftShare} · ${100 - today.leftShare}`}</dd></div>
                </dl>
              </div>
            </section>

            {change ? <ChangeCard /> : (
            <Card onClick={() => go('metric', { id: 'evenness' })} label={t('Today’s insight')}>
              <p className="label">{t('Today’s insight')}</p>
              <p className="card-title">{t('Your afternoon walk was your steadiest this week')}</p>
              <p>{t('Your steps stayed even for all 25 minutes of your 15:00 walk.')}</p>
              <span className="link-ish">{t('See step evenness')}<Icon name="next" size={16} /></span>
            </Card>
            )}

            {onHold ? <HoldCard /> : next ? (
              <section className="card">
                <p className="label">{t('Recommended next')}</p>
                <p className="meta-row">
                  <span>{t(TYPE[next.type])}</span><span>{t('{m} min', { m: next.minutes })}</span><span>{t(INTENSITY[next.intensity])}</span>
                </p>
                <p className="card-title">{l(next.title)}</p>
                <p>{whyText(next, today, goals, l, num)}</p>
                <div className="btn-row">
                  <Button onClick={() => go('session', { id: next.id })}>{t('Start activity')}</Button>
                  <Button kind="secondary" onClick={() => go('activity', { id: next.id })}>{t('See steps')}</Button>
                </div>
              </section>
            ) : (
              <section className="card">
                <p className="card-title">{t('Today’s plan is done')}</p>
                <p>{t('Rest well. Tomorrow’s plan is ready in the morning.')}</p>
              </section>
            )}
            <p className="meta center">{t('Synced at {time}', { time: today.lastSync })} · <Tag kind="beta" /> {t('Wellness guide, not a medical assessment')}</p>
          </>
        )}
      </div>
    </div>
  );
}

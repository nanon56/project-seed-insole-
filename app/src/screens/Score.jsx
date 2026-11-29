import React from 'react';
import { useStore } from '../store.jsx';
import { Screen, Tag, Ring, LineChart, Note, Button } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { PART, PART_TAG, PART_ABOUT, PART_METRIC, ZONE, byId, dayMonth } from '../content.js';
import { zoneOf, lowestPart, WEIGHTS } from '../data/score.js';

export default function Score() {
  const { state, t, l, go, score, history, onHold } = useStore();
  const zone = zoneOf(score.total);
  const low = lowestPart(score.parts);
  const weeks = [0, 1, 2, 3].map((w) => {
    const d = history.slice(w * 7, w * 7 + 7);
    return Math.round(d.reduce((a, x) => a + x.score.total, 0) / d.length);
  });
  const help = { activity: 'brisk-walk', steadiness: 'heel-toe', balance: 'single-leg', posture: 'ankle-arch' };

  return (
    <Screen back="Today" title={t('Movement Score')}>
      <section className="card score-hero">
        <Ring value={score.total} max={100} size={156} stroke={14}>
          <b className="ring-big">{score.total}</b><small>/100</small>
        </Ring>
        <span className={`zone zone--${zone}`}><Icon name={zone === 'green' ? 'check' : 'target'} size={16} />{t(ZONE[zone])}</span>
        <p>{t('Up {n} points on your average four weeks ago.', { n: weeks[3] - weeks[0] })}</p>
      </section>

      <h2 className="section-title">{t('What makes up your score')}</h2>
      {Object.entries(score.parts).map(([k, v]) => (
        <section key={k} className="card">
          <div className="part-head">
            <p className="card-title">{t(PART[k])}</p>
            <span className="part-val">{v ?? '–'}<small>/100</small></span>
          </div>
          <span className="meter meter--lg"><span style={{ width: `${v ?? 0}%` }} /></span>
          <p>{v == null ? t('Paused until both insoles connect.') : t(PART_ABOUT[k])}</p>
          <p className="meta-row"><Tag kind={PART_TAG[k]} /><span>{t('{n}% of your score', { n: WEIGHTS[k] * 100 })}</span></p>
          {k === low && !onHold && (
            <Button kind="secondary" icon="plus" onClick={() => go('activity', { id: help[k] })}>
              {t('Raise it: {name}', { name: l(byId(help[k]).title) })}
            </Button>
          )}
          <button type="button" className="link" onClick={() => go('metric', { id: PART_METRIC[k] })}>
            {t('See {part} details', { part: t(PART[k]).toLowerCase() })}<Icon name="next" size={16} />
          </button>
        </section>
      ))}

      <section className="card">
        <p className="card-title">{t('Your last four weeks')}</p>
        <LineChart label={t('Weekly average score')} min={40} max={100} band={[70, 100]}
          data={weeks.map((v, i) => ({ value: v, label: dayMonth(history[i * 7].date, state.lang) }))} />
        <p className="meta">{t('Shaded area: green zone, 70 and above.')}</p>
      </section>

      <section className="card">
        <p className="card-title">{t('How the score works')}</p>
        <p>{t('Your insoles measure how much you move and how you walk. Seed turns that into four parts, each scored against your own goals and a balanced walking pattern, then adds them up.')}</p>
        <ul className="plain-list">
          <li><b>70–100</b> {t('In your green zone: active and steady.')}</li>
          <li><b>50–69</b> {t('Building up: one or two parts have room to grow.')}</li>
          <li><b>{t('Below 50')}</b> {t('Needs a boost: start with short, gentle activities.')}</li>
        </ul>
        <Note icon="shield">{t('The score is a wellness guide based on your insole data. It is not a medical assessment and does not diagnose any condition.')}</Note>
      </section>
    </Screen>
  );
}

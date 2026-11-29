import React from 'react';
import { useStore } from '../store.jsx';
import { Screen, Card, Tag, BarChart, LineChart, Foot, Button, Note, Ring } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { METRICS, metric } from '../metrics.js';
import { byId, TYPE, INTENSITY } from '../content.js';

function valueText(m, d, t, num) {
  if (m.id === 'balance') return `${d.leftShare}·${100 - d.leftShare}`;
  if (m.id === 'pressure') return t('4 points per foot');
  const v = m.value(d);
  return m.id === 'steps' ? num(v) : v;
}

export default function Insights() {
  const { t, num, go, today, goals, history, state, both } = useStore();
  return (
    <Screen title={t('Insights')}>
      <p className="lead">{t('Today at a glance. Tap one to see more.')}</p>
      {state.demo.firstDay && (
        <Note>{t('Insights fill in after about 2 hours of walking. Here is how they will look.')}</Note>
      )}
      <div className="tiles">
        {METRICS.map((m) => {
          const paused = m.needsBoth && !both;
          const [v, max] = !paused && m.ring ? m.ring(today, goals, history) : [0, 1];
          return (
            <Card key={m.id} className="tile" onClick={() => go('metric', { id: m.id })} label={t(m.title)}>
              {m.id === 'pressure' && !paused ? (
                <div className="tile-feet"><Foot side="left" values={today.pressure.left} size={40} /><Foot side="right" values={today.pressure.right} size={40} tone="ink" /></div>
              ) : (
                <Ring value={v} max={max} size={96} stroke={9}>
                  <b>{paused ? '–' : valueText(m, today, t, num)}</b>
                  {!paused && <small>{m.id === 'balance' ? t('L · R') : m.unit && t(m.unit)}</small>}
                </Ring>
              )}
              <span className="tile-title">{t(m.title)}</span>
              <span className="tile-status">{paused ? t('Paused') : t(m.short(today, history, goals))}</span>
              {m.tag !== 'measured' && <Tag kind={m.tag} />}
            </Card>
          );
        })}
      </div>
      <p className="meta center">{t('Measured by your insoles unless marked Estimated or Experimental.')}</p>
    </Screen>
  );
}

export function MetricDetail({ id }) {
  const { t, l, num, go, today, goals, history, state, both, insoles } = useStore();
  const m = metric(id);
  const help = byId(m.helps);
  const c = m.chart?.(history, goals);

  if (m.needsBoth && !both) {
    return (
      <Screen back="Insights" title={t(m.title)}>
        <section className="card card--alert">
          <p className="card-title">{t('Paused until both insoles connect')}</p>
          <p>{t(insoles.left.link !== 'connected' ? 'This needs readings from both feet. Your left insole is not connected.' : 'This needs readings from both feet. Your right insole is not connected.')}</p>
          <Button onClick={() => go('troubleshoot')}>{t('Fix the connection')}</Button>
        </section>
      </Screen>
    );
  }

  return (
    <Screen back="Insights" title={t(m.title)}>
      <section className="card">
        <p className="meta-row"><Tag kind={m.tag} /><span>{t('Today')}</span></p>
        {m.id === 'balance' ? (
          <>
            <div className="lr" role="img" aria-label={t('Left {l}%, right {r}%', { l: today.leftShare, r: 100 - today.leftShare })}>
              <span className="lr-l" style={{ width: `${today.leftShare}%` }}>{t('L')} {today.leftShare}%</span>
              <span className="lr-r" style={{ width: `${100 - today.leftShare}%` }}>{100 - today.leftShare}% {t('R')}</span>
            </div>
            <p className="card-title">{t(m.verdict(today, history, goals))}</p>
          </>
        ) : m.id === 'pressure' ? (
          <>
            <div className="feet">
              <figure><Foot side="left" values={today.pressure.left} /><figcaption>{t('Left')}</figcaption></figure>
              <table className="pressure-table">
                <thead><tr><th /><th>{t('L')}</th><th>{t('R')}</th></tr></thead>
                <tbody>
                  {['toe', 'ball', 'arch', 'heel'].map((k) => (
                    <tr key={k}><th>{t({ toe: 'Toe', ball: 'Ball', arch: 'Outer arch', heel: 'Heel' }[k])}</th>
                      <td>{today.pressure.left[k]}%</td><td>{today.pressure.right[k]}%</td></tr>
                  ))}
                </tbody>
              </table>
              <figure><Foot side="right" values={today.pressure.right} tone="ink" /><figcaption>{t('Right')}</figcaption></figure>
            </div>
            <p className="card-title">{t(m.verdict())}</p>
          </>
        ) : (
          <>
            <p className="big-num">{m.id === 'steps' ? num(m.value(today)) : m.value(today)} <span className="unit">{t(m.unit)}</span></p>
            <p className="card-title">{t(m.verdict(today, history, goals))}</p>
          </>
        )}
      </section>

      {c && (
        <section className="card">
          <p className="card-title">{t('Last 7 days')}</p>
          {c.type === 'bar'
            ? <BarChart data={c.data} goal={c.goal} label={t('{m}, last 7 days', { m: t(m.title) })} />
            : <LineChart data={c.data} min={c.min} max={c.max} band={c.band} label={t('{m}, last 7 days', { m: t(m.title) })} />}
          {c.goal && <p className="meta">{t('Dashed line: your goal of {n}. Dark bars reached it.', { n: num(c.goal) })}</p>}
          {c.band && <p className="meta">{t('Shaded area: the usual range of 47% to 53%.')}</p>}
        </section>
      )}

      <section className="card">
        <p className="card-title">{t('What this means')}</p>
        <p>{t(m.meaning)}</p>
      </section>

      {m.doctor && (
        <section className="card">
          <p className="card-title">{t('Worth mentioning to your doctor')}</p>
          <p>{t(m.doctor)}</p>
          <Button kind="secondary" icon="share" onClick={() => go('report')}>{t('Share a report')}</Button>
        </section>
      )}

      <Card onClick={() => go('activity', { id: help.id })} label={l(help.title)}>
        <p className="label">{t('What helps')}</p>
        <p className="card-title">{l(help.title)}</p>
        <p className="meta-row"><span>{t(TYPE[help.type])}</span><span>{t('{m} min', { m: help.minutes })}</span><span>{t(INTENSITY[help.intensity])}</span></p>
        <p>{l(help.summary)}</p>
      </Card>
    </Screen>
  );
}

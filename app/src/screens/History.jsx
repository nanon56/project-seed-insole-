import React, { useState } from 'react';
import { useStore } from '../store.jsx';
import { Screen, Segmented, BarChart, LineChart, Button } from '../components/ui.jsx';
import { WEEKDAY, WEEKDAY_1, dayMonth, hm, byId } from '../content.js';

const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const weekOf = (h, w) => h.slice(w * 7, w * 7 + 7);

function Change({ now, then }) {
  const { t } = useStore();
  const d = Math.round(now - then);
  if (d === 0) return <span className="delta">{t('Same')}</span>;
  return <span className={`delta ${d > 0 ? 'delta--up' : ''}`}>{d > 0 ? '+' : '−'}{Math.abs(d).toLocaleString('en-US')}</span>;
}

export default function History() {
  const { t } = useStore();
  const [view, setView] = useState('week');
  return (
    <Screen back="Activities" title={t('History')}>
      <Segmented label={t('Period')} value={view} onChange={setView}
        options={[['day', t('Day')], ['week', t('Week')], ['month', t('Month')]]} />
      {view === 'day' && <DayView />}
      {view === 'week' && <WeekView />}
      {view === 'month' && <MonthView />}
    </Screen>
  );
}

function WeekView() {
  const { state, dispatch, t, l, num, go, history, goals, notify } = useStore();
  const [picked, setPicked] = useState(null);
  const now = weekOf(history, 3), last = weekOf(history, 2);
  const s = (w, k) => avg(w.map((d) => d[k]));
  const sc = (w) => avg(w.map((d) => d.score.total));
  const met = now.filter((d) => d.steps >= goals.steps).length;
  const metLast = last.filter((d) => d.steps >= goals.steps).length;
  const pct = Math.round((s(now, 'steps') / s(last, 'steps') - 1) * 100);
  const p = picked != null ? now[picked] : null;
  const next = byId('park-walk');

  return (
    <>
      <section className="card">
        <p className="label">{dayMonth(now[0].date, state.lang)} – {dayMonth(now[6].date, state.lang)} · {t('steps per day')}</p>
        <p className="big-num">{num(s(now, 'steps'))}</p>
        <p>{t('Up {n}% on last week. You reached your goal on {d} of 7 days (last week: {l}).', { n: pct, d: met, l: metLast })}</p>
        <BarChart data={now.map((d, i) => ({ value: d.steps, label: WEEKDAY_1[i], full: t(WEEKDAY[i]) }))} goal={goals.steps}
          onPick={setPicked} picked={picked} label={t('Steps each day this week')} format={num} />
        <p className="meta">{t('Tap a day to see it. Dark bars reached your goal.')}</p>
        {p && (
          <div className="day-pop">
            <b>{t(WEEKDAY[picked])} {dayMonth(p.date, state.lang)}</b>
            <span>{t('{n} steps', { n: num(p.steps) })} · {hm(p.walkMin, t)} · {t('Score {n}', { n: p.score.total })}</span>
          </div>
        )}
      </section>

      <section className="card">
        <p className="card-title">{t('This week compared with last week')}</p>
        <table className="compare">
          <thead><tr><th /><th>{t('This week')}</th><th>{t('Last week')}</th><th>{t('Change')}</th></tr></thead>
          <tbody>
            <tr><th>{t('Steps a day')}</th><td>{num(s(now, 'steps'))}</td><td>{num(s(last, 'steps'))}</td><td><Change now={s(now, 'steps')} then={s(last, 'steps')} /></td></tr>
            <tr><th>{t('Walking a day')}</th><td>{t('{m} min', { m: Math.round(s(now, 'walkMin')) })}</td><td>{t('{m} min', { m: Math.round(s(last, 'walkMin')) })}</td><td><Change now={s(now, 'walkMin')} then={s(last, 'walkMin')} /></td></tr>
            <tr><th>{t('Movement Score')}</th><td>{Math.round(sc(now))}</td><td>{Math.round(sc(last))}</td><td><Change now={sc(now)} then={sc(last)} /></td></tr>
            <tr><th>{t('Step evenness')}</th><td>{Math.round(s(now, 'evenness'))}</td><td>{Math.round(s(last, 'evenness'))}</td><td><Change now={s(now, 'evenness')} then={s(last, 'evenness')} /></td></tr>
          </tbody>
        </table>
      </section>

      <section className="card">
        <p className="card-title">{t('What changed')}</p>
        <ul className="plain-list">
          <li>{t('Tuesday was your most active day in a month, with {n} steps.', { n: num(now[1].steps) })}</li>
          <li>{t('Thursday was quiet. Rest days are part of a good week.')}</li>
          <li>{t('Your steps got more even for the third week running.')}</li>
        </ul>
      </section>

      <section className="card">
        <p className="label">{t('For next week')}</p>
        <p className="card-title">{t('Add one longer, easy walk')}</p>
        <p>{t('Your stamina is building. One 30-minute easy walk on a quiet day, like Thursday, would lift your weekly average.')}</p>
        <div className="btn-row">
          <Button onClick={() => { dispatch({ type: 'add', id: next.id }); notify(t('Added to today’s plan')); }}>{t('Add to plan')}</Button>
          <Button kind="secondary" onClick={() => go('activity', { id: next.id })}>{l(next.title)}</Button>
        </div>
      </section>
    </>
  );
}

function DayView() {
  const { t, num, today, goals, score } = useStore();
  const hours = today.hourly.slice(6, 21).map((v, i) => ({ value: v, label: (i + 6) % 3 === 0 ? String(i + 6) : '' }));
  return (
    <>
      <section className="card">
        <p className="label">{t('Today')}</p>
        <p className="big-num">{num(today.steps)} <span className="unit">{t('steps')}</span></p>
        <p>{t('Most of your walking was around 08:00 and 15:00.')}</p>
        <BarChart data={hours} label={t('Steps by hour today')} />
        <p className="meta">{t('Steps each hour, 06:00 to 20:00.')}</p>
      </section>
      <section className="card">
        <dl className="kv kv--grid">
          <div><dt>{t('Walking')}</dt><dd>{hm(today.walkMin, t)}</dd></div>
          <div><dt>{t('Active')}</dt><dd>{t('{n} of {g} min', { n: today.activeMin, g: goals.activeMin })}</dd></div>
          <div><dt>{t('Rhythm')}</dt><dd>{t('{n} steps / min', { n: today.rhythm })}</dd></div>
          <div><dt>{t('Score')}</dt><dd>{score.total}</dd></div>
        </dl>
      </section>
    </>
  );
}

function MonthView() {
  const { state, t, num, history, goals } = useStore();
  const weeks = [0, 1, 2, 3].map((w) => weekOf(history, w));
  const data = weeks.map((w) => ({ value: Math.round(avg(w.map((d) => d.steps))), label: dayMonth(w[0].date, state.lang) }));
  const scores = weeks.map((w) => ({ value: Math.round(avg(w.map((d) => d.score.total))), label: dayMonth(w[0].date, state.lang) }));
  return (
    <>
      <section className="card">
        <p className="label">{t('November · average steps per day, by week')}</p>
        <p className="big-num">{num(avg(data.map((d) => d.value)))}</p>
        <p>{t('Every week this month was more active than the one before.')}</p>
        <BarChart data={data} goal={goals.steps} label={t('Average steps per day for each week of November')} />
      </section>
      <section className="card">
        <p className="card-title">{t('Movement Score by week')}</p>
        <LineChart data={scores} min={40} max={100} band={[70, 100]} label={t('Weekly average Movement Score')} />
        <p className="meta">{t('Shaded area: green zone, 70 and above.')}</p>
      </section>
      <section className="card">
        <p className="card-title">{t('Goal progress')}</p>
        <p>{t('{n} of 28 days reached {g} steps.', { n: history.filter((d) => d.steps >= goals.steps).length, g: num(goals.steps) })}</p>
        <div className="progress-line"><span style={{ width: `${(history.filter((d) => d.steps >= goals.steps).length / 28) * 100}%` }} /></div>
      </section>
    </>
  );
}

import React, { useEffect, useState } from 'react';
import { useStore } from '../store.jsx';
import { Screen, Chip, Button, Row, Toggle, Foot, Steps } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { device } from '../data/mock.js';

const SENSOR = { heel: 'Heel', arch: 'Outer arch', ball: 'Ball', toe: 'Toe', motion: 'Motion sensor' };

function sideState(state, side) {
  if (side === 'left') return { on: true, battery: device.left.battery };
  const r = state.demo.right;
  return { on: r !== 'off', battery: r === 'low' ? 12 : device.right.battery };
}

// Both insoles drawn with every sensor where it sits, optionally with simulated live load
function InsoleMap() {
  const { state, t, go, today } = useStore();
  const [live, setLive] = useState(false);
  const v = useLive(live);
  const rightOn = state.demo.right !== 'off';
  // Not live: today's average share of each step per area, scaled so the busiest area reads darkest
  const load = (side) => (live ? v : Object.fromEntries(Object.entries(today.pressure[side]).map(([k, x]) => [k, x * 2.5])));
  const shown = (side, k) => (side === 'right' && !rightOn ? '–' : live ? `${v[k]}` : `${today.pressure[side][k]}%`);
  return (
    <>
    <section className="card">
      <p className="card-title">{t('Where your weight goes')}</p>
      <p className="meta">{live ? t('Live load on each area. Stronger colour means more weight right now.') : t('Today’s average step. Stronger colour means more weight on that area.')}</p>
      <div className="feet feet--map">
        {['left', 'right'].map((side) => {
          const on = side === 'left' || rightOn;
          return (
            <figure key={side}>
              <Foot side={side} size={116} map={{ on, load: load(side) }} dashed={!on} />
              <figcaption>{t(side === 'left' ? 'Left' : 'Right')}{!on && ` · ${t('No signal')}`}</figcaption>
            </figure>
          );
        })}
      </div>
      <p className="scale-key">{t('Less')}<i aria-hidden="true" />{t('More')}</p>
      <table className="area-table">
        <thead><tr><th>{t('Area')}</th><th>{t('Left')}</th><th>{t('Right')}</th></tr></thead>
        <tbody>
          {['toe', 'ball', 'arch', 'heel'].map((k, i) => (
            <tr key={k}>
              <th><span className="area-name"><span className="sensor-num">{i + 1}</span>{t(SENSOR[k])}</span></th>
              <td>{shown('left', k)}</td><td>{shown('right', k)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="motion-key"><i aria-hidden="true" />{t('Motion sensor, in the middle of each insole')}</p>
    </section>
    <Toggle id="map-live" label={t('Show live readings')} sub={t('Walk on the spot and watch each area light up as it takes your weight.')} checked={live} onChange={setLive} />
    <Button kind="secondary" icon="sensor" onClick={() => go('sensors')}>{t('Check each sensor')}</Button>
    </>
  );
}

export default function Insoles() {
  const { state, t, go, today } = useStore();
  return (
    <Screen title={t('My insoles')}>
      <InsoleMap />
      {['left', 'right'].map((side) => {
        const s = sideState(state, side);
        const tone = !s.on ? 'bad' : s.battery < 20 ? 'warn' : 'good';
        return (
          <section key={side} className={`card ${tone === 'bad' ? 'card--alert' : ''}`}>
            <div className="insole-head">
              <span className="insole-icon"><Icon name="insole" size={26} /></span>
              <div className="row-text"><b>{t(side === 'left' ? 'Left insole' : 'Right insole')}</b>
                <span>{s.on ? t('Synced at {time}', { time: today.lastSync }) : t('Last seen 2 hours ago')}</span></div>
              <Chip tone={tone}>{t(!s.on ? 'Not connected' : s.battery < 20 ? 'Battery low' : 'Connected')}</Chip>
            </div>
            {s.on && (
              <div className="battery">
                <Icon name="battery" size={22} />
                <span className="meter"><span className={s.battery < 20 ? 'low' : ''} style={{ width: `${s.battery}%` }} /></span>
                <b>{s.battery}%</b>
              </div>
            )}
            {s.on && s.battery < 20 && <p>{t('About 1 day left. Charge it tonight on the pad that came with your insoles.')}</p>}
            {!s.on && (
              <>
                <p>{t('Steps still count from the left insole. Balance and foot pressure are paused.')}</p>
                <Button onClick={() => go('troubleshoot')}>{t('Fix the connection')}</Button>
              </>
            )}
          </section>
        );
      })}
      <section className="card card--list">
        <Row icon="sync" title={t('Connection help')} sub={t('Step-by-step fixes')} onClick={() => go('troubleshoot')} />
        <Row icon="plus" title={t('Pair a new insole')} sub={t('For a replacement or a second pair')} onClick={() => go('pair')} />
        <Row icon="sliders" title={t('Insole settings')} sub={t('Sync, firmware, find my insole')} onClick={() => go('insole-settings')} />
      </section>
      <p className="meta center">{t('Firmware {v} · up to date', { v: device.left.firmware })}</p>
    </Screen>
  );
}

// Simulated live readings: a walking cycle moves load from heel to toe
function useLive(on) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => setTick((x) => x + 1), 250);
    return () => clearInterval(id);
  }, [on]);
  const phase = (tick % 8) / 8;
  const wave = (c) => Math.round(Math.max(0, Math.cos((phase - c) * 2 * Math.PI)) * 100);
  return { heel: wave(0.1), arch: Math.round(wave(0.3) * 0.5), ball: wave(0.5), toe: Math.round(wave(0.65) * 0.6), motion: 40 + (tick % 4) * 15 };
}

export function Sensors() {
  const { state, t } = useStore();
  const [live, setLive] = useState(false);
  const [check, setCheck] = useState('idle');
  const v = useLive(live);
  const rightOn = state.demo.right !== 'off';

  const run = () => { setCheck('running'); setTimeout(() => setCheck('done'), 2200); };
  const st = (side, id) => (side === 'right' && !rightOn ? 'off' : 'ok');

  return (
    <Screen back="My insoles" title={t('Sensors')}>
      <p className="lead">{t('Each insole has 4 pressure sensors and 1 motion sensor. Here you can check that every one is working.')}</p>
      <section className="card">
        <div className="feet">
          <figure><Foot side="left" status={{ heel: 'ok', arch: 'ok', ball: 'ok', toe: 'ok' }} /><figcaption>{t('Left')}</figcaption></figure>
          <figure><Foot side="right" status={Object.fromEntries(['heel', 'arch', 'ball', 'toe'].map((k) => [k, st('right', k)]))} dashed={!rightOn} /><figcaption>{t('Right')}</figcaption></figure>
        </div>
        <p className="meta center legend"><span className="dot dot--ok" />{t('Working')}<span className="dot dot--off" />{t('No signal')}</p>
      </section>

      <Toggle id="live" label={t('Show live readings')} sub={t('Walk on the spot to see the load move from heel to toe.')} checked={live} onChange={setLive} />

      {['left', 'right'].map((side) => (
        <section key={side} className="card">
          <p className="card-title">{t(side === 'left' ? 'Left insole' : 'Right insole')}</p>
          <table className="sensor-table">
            <thead><tr><th>{t('Sensor')}</th><th>{t('Status')}</th><th>{live ? t('Load now') : ''}</th></tr></thead>
            <tbody>
              {device.sensors.map((s) => {
                const ok = st(side, s.id) === 'ok';
                return (
                  <tr key={s.id}>
                    <th>{t(SENSOR[s.id])}</th>
                    <td><span className={`sensor-st ${ok ? 'ok' : 'off'}`}><Icon name={ok ? 'check' : 'off'} size={16} />{t(ok ? 'Working' : 'No signal')}</span></td>
                    <td>{live && ok && <span className="meter meter--live"><span style={{ width: `${v[s.id]}%` }} /></span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}

      <section className="card">
        <p className="card-title">{t('Sensor check')}</p>
        <p>{t('Stand still for 10 seconds, then walk 10 steps. Seed compares each sensor with its factory reading.')}</p>
        {check === 'done' ? (
          rightOn
            ? <Chip tone="good">{t('All 10 sensors working')}</Chip>
            : <Chip tone="bad">{t('Left: 5 of 5 working. Right: no signal')}</Chip>
        ) : (
          <Button kind="secondary" icon="sensor" disabled={check === 'running'} onClick={run}>
            {check === 'running' ? t('Checking…') : t('Run sensor check')}
          </Button>
        )}
      </section>
    </Screen>
  );
}

export function Troubleshoot() {
  const { state, dispatch, t, tab, go } = useStore();
  const [status, setStatus] = useState(state.demo.right === 'off' ? 'idle' : 'connected');
  const reconnect = () => {
    setStatus('trying');
    setTimeout(() => { dispatch({ type: 'demo', value: { right: 'connected' } }); setStatus('connected'); }, 1800);
  };

  return (
    <Screen back="Back" title={t('Connection help')}>
      {status === 'connected' ? (
        <section className="card done-hero">
          <span className="done-mark"><Icon name="check" size={40} /></span>
          <p className="card-title">{t('Both insoles connected')}</p>
          <p>{t('Your data is synced. Balance and foot pressure are back on.')}</p>
          <Button onClick={() => tab('today')}>{t('Back to Today')}</Button>
        </section>
      ) : (
        <>
          <section className="card card--alert">
            <p className="card-title">{t('Right insole not connected')}</p>
            <p>{t('Last seen 2 hours ago. Try these in order.')}</p>
          </section>
          <section className="card">
            <Steps items={[
              { en: 'Bring your phone within 1 metre of your shoes.', th: 'นำโทรศัพท์มาไว้ใกล้รองเท้าไม่เกิน 1 เมตร' },
              { en: 'Tap the heel of the right insole twice. A small light should blink.', th: 'แตะส้นของแผ่นรองข้างขวาสองครั้ง ไฟดวงเล็กควรกะพริบ' },
              { en: 'No light? Charge it on its pad for 15 minutes.', th: 'ถ้าไฟไม่ติด ให้ชาร์จบนแท่นชาร์จ 15 นาที' },
              { en: 'Turn Bluetooth off and on in your phone settings.', th: 'ปิดแล้วเปิดบลูทูธใหม่ในการตั้งค่าโทรศัพท์' },
            ]} />
          </section>
          <div className="btn-stack">
            <Button icon="sync" disabled={status === 'trying'} onClick={reconnect}>{status === 'trying' ? t('Looking for your insole…') : t('Try reconnecting')}</Button>
            <Button kind="secondary" onClick={() => go('pair')}>{t('Pair again')}</Button>
          </div>
          <p className="meta center">{t('If reconnecting does not work, pair the insole again. Your data is kept.')}</p>
        </>
      )}
    </Screen>
  );
}

export function InsoleSettings() {
  const { t, notify } = useStore();
  const [auto, setAuto] = useState(true);
  const [wifi, setWifi] = useState(false);
  return (
    <Screen back="My insoles" title={t('Insole settings')}>
      <Toggle id="auto" label={t('Sync automatically')} sub={t('Every 15 minutes while your phone is nearby')} checked={auto} onChange={setAuto} />
      <Toggle id="wifi" label={t('Sync only on Wi-Fi')} sub={t('Saves mobile data')} checked={wifi} onChange={setWifi} />
      <section className="card card--list">
        <Row icon="light" title={t('Find my insole')} sub={t('Makes the light on each insole blink')} onClick={() => notify(t('Both insole lights are blinking'))} />
        <Row icon="sync" title={t('Check for updates')} sub={t('Firmware {v}', { v: device.left.firmware })} onClick={() => notify(t('Your insoles are up to date'))} />
      </section>
      <p className="meta">{t('Serial numbers: {l} and {r}', { l: device.left.serial, r: device.right.serial })}</p>
    </Screen>
  );
}

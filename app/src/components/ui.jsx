import React from 'react';
import Icon from './Icon.jsx';
import { useStore } from '../store.jsx';

export function Screen({ title, back, children, action }) {
  const { back: goBack, t } = useStore();
  return (
    <div className="screen">
      {(back || title) && (
        <header className="screen-head">
          {back && (
            <button type="button" className="back" onClick={goBack}>
              <Icon name="back" size={20} />{t(back)}
            </button>
          )}
          {title && <h1 className="screen-title">{title}</h1>}
          {action}
        </header>
      )}
      <div className="stack">{children}</div>
    </div>
  );
}

export function Button({ kind = 'primary', children, icon, ...rest }) {
  return (
    <button type="button" className={`btn btn--${kind}`} {...rest}>
      {icon && <Icon name={icon} size={20} />}{children}
    </button>
  );
}

export const Card = ({ children, className = '', onClick, label }) =>
  onClick ? (
    <button type="button" className={`card card--link ${className}`} onClick={onClick} aria-label={label}>{children}</button>
  ) : (
    <section className={`card ${className}`}>{children}</section>
  );

// Status always pairs colour with an icon and words
const STATUS_ICON = { good: 'check', warn: 'alert', bad: 'off', off: 'sync' };
export const Chip = ({ tone, children }) => (
  <span className={`chip chip--${tone}`}><Icon name={STATUS_ICON[tone]} size={16} />{children}</span>
);

const TAG = { measured: ['check', 'Measured'], estimated: ['approx', 'Estimated'], experimental: ['flask', 'Experimental'], beta: ['flask', 'Beta'] };
export function Tag({ kind }) {
  const { t } = useStore();
  const [icon, text] = TAG[kind];
  return <span className={`tag tag--${kind}`}><Icon name={icon} size={14} />{t(text)}</span>;
}

export function Row({ icon, title, sub, onClick, right }) {
  return (
    <button type="button" className="row" onClick={onClick}>
      {icon && <span className="row-icon"><Icon name={icon} size={20} /></span>}
      <span className="row-text"><b>{title}</b>{sub && <span>{sub}</span>}</span>
      {right}
      <Icon name="next" size={18} className="row-chev" />
    </button>
  );
}

export function Toggle({ id, label, sub, checked, onChange }) {
  return (
    <label className="toggle" htmlFor={id}>
      <span className="row-text"><b>{label}</b>{sub && <span>{sub}</span>}</span>
      <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch" aria-hidden="true" />
    </label>
  );
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="seg" role="tablist" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" role="tab" aria-selected={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}

export function Ring({ value, max, size = 132, stroke = 12, children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(value / max, 1);
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        {p > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={`${p * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} className="ring-arc" />}
      </svg>
      <div className="ring-val">{children}</div>
    </div>
  );
}

// Bars with an optional goal line. Each bar is a button when onPick is given.
export function BarChart({ data, goal, max, onPick, picked, label, format = (v) => v }) {
  const W = 320, H = 150, top = 18, base = H - 24;
  const m = max ?? Math.max(goal ?? 0, ...data.map((d) => d.value)) * 1.12;
  const y = (v) => base - (v / m) * (base - top);
  const bw = W / data.length;
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={label}>
        {goal != null && <line x1="0" x2={W} y1={y(goal)} y2={y(goal)} className="goal-line" />}
        {data.map((d, i) => {
          const met = goal == null || d.value >= goal;
          return (
            <g key={i}>
              <rect x={i * bw + bw * 0.18} y={y(d.value)} width={bw * 0.64} height={Math.max(base - y(d.value), 2)} rx="6"
                className={`bar ${met ? 'bar--met' : ''} ${picked === i ? 'bar--picked' : ''}`} />
              <text x={i * bw + bw / 2} y={H - 6} textAnchor="middle" className="axis">{d.label}</text>
            </g>
          );
        })}
      </svg>
      {onPick && (
        <div className="bar-hits" style={{ gridTemplateColumns: `repeat(${data.length},1fr)` }}>
          {data.map((d, i) => (
            <button key={i} type="button" aria-pressed={picked === i} aria-label={`${d.full ?? d.label}: ${format(d.value)}`} onClick={() => onPick(i)} />
          ))}
        </div>
      )}
    </div>
  );
}

export function LineChart({ data, min = 0, max = 100, label, band }) {
  const W = 320, H = 130, top = 14, base = H - 24, pad = 14;
  const x = (i) => pad + (i / (data.length - 1)) * (W - pad * 2);
  const y = (v) => base - ((v - min) / (max - min)) * (base - top);
  const pts = data.map((d, i) => `${x(i)},${y(d.value)}`).join(' ');
  const last = data[data.length - 1];
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={label}>
        {band && <rect x="0" width={W} y={y(band[1])} height={y(band[0]) - y(band[1])} className="band" />}
        {!band && <polyline points={`${x(0)},${base} ${pts} ${x(data.length - 1)},${base}`} className="area" />}
        <polyline points={pts} className="line" />
        <circle cx={x(data.length - 1)} cy={y(last.value)} r="5" className="dot" />
        {data.map((d, i) => d.label && <text key={i} x={x(i)} y={H - 6} textAnchor="middle" className="axis">{d.label}</text>)}
      </svg>
    </div>
  );
}

const FOOT = 'M30 4C44 4 52 18 52 40c0 22-6 34-6 52 0 20 4 32-4 42-6 6-20 6-25-1-7-9-3-23-4-41-1-20-5-32-5-52C8 18 16 4 30 4Z';
// Pressure points sit where the 4 sensors are in the insole (left-foot coordinates; right is mirrored)
const POINTS = { toe: [33, 16], ball: [37, 42], arch: [17, 78], heel: [30, 114] };
// Insole areas, one per pressure sensor (left-foot coordinates; right is mirrored). The inner arch has no sensor.
const AREAS = { toe: [0, 0, 60, 30], ball: [0, 30, 60, 28], arch: [0, 58, 30, 40], heel: [0, 98, 60, 42] };
const AREA_LABEL = { toe: [30, 16], ball: [33, 44], arch: [15, 78], heel: [30, 118] };

// map: { on, load } draws the insole split into areas, each shaded by its load (0-100)
export function Foot({ side, values, tone = 'accent', size = 86, dashed, status, map }) {
  const h = Math.round(size * 140 / 60);
  const clip = `foot-clip-${side}`;
  return (
    <svg width={size} height={h} viewBox="0 0 60 140" aria-hidden="true" className={`foot foot--${tone} ${map ? 'foot--map' : ''}`}>
      <g transform={side === 'right' ? 'translate(60 0) scale(-1 1)' : undefined}>
        {map ? (
          <>
            <clipPath id={clip}><path d={FOOT} /></clipPath>
            <g clipPath={`url(#${clip})`}>
              <rect x="30" y="58" width="30" height="40" className="zone-area zone-area--none" />
              {Object.entries(AREAS).map(([k, [x, y, w, hh]]) => (
                <rect key={k} x={x} y={y} width={w} height={hh} className={`zone-area ${map.on ? '' : 'zone-area--off'}`}
                  style={map.on ? { fillOpacity: 0.12 + 0.88 * Math.min(map.load[k] / 100, 1) } : undefined} />
              ))}
              <path d="M0 30H60M0 58H60M0 98H60M30 58V98" className="area-gap" />
              <rect x="24" y="73" width="12" height="9" rx="2.5" className="area-motion" />
            </g>
            <path d={FOOT} className={`foot-shape foot-outline ${dashed ? 'foot-shape--dashed' : ''}`} />
          </>
        ) : (
          <path d={FOOT} className={`foot-shape ${dashed ? 'foot-shape--dashed' : ''}`} />
        )}
        {values && Object.entries(POINTS).map(([k, [cx, cy]]) => (
          <circle key={k} cx={cx} cy={cy} r={4 + values[k] / 4} className="foot-pt" style={{ opacity: 0.3 + values[k] / 60 }} />
        ))}
        {status && Object.entries(POINTS).map(([k, [cx, cy]]) => (
          <circle key={k} cx={cx} cy={cy} r="6" className={`foot-sensor foot-sensor--${status[k]}`} />
        ))}
      </g>
      {map && Object.entries(AREA_LABEL).map(([k, [cx, cy]], i) => {
        const x = side === 'right' ? 60 - cx : cx;
        return (
          <g key={k} className="area-tag">
            <circle cx={x} cy={cy} r="6.5" />
            <text x={x} y={cy + 2.8} textAnchor="middle">{i + 1}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function Toast() {
  const { toast } = useStore();
  return <div className="toast" role="status" aria-live="polite">{toast && <span><Icon name="check" size={18} />{toast}</span>}</div>;
}

export const Skeleton = ({ h = 120 }) => <div className="skeleton" style={{ height: h }} aria-hidden="true" />;

export function Steps({ items }) {
  const { l } = useStore();
  return (
    <ol className="num-list">
      {items.map((s, i) => <li key={i}><span className="num">{i + 1}</span><span>{l(s)}</span></li>)}
    </ol>
  );
}

export function Note({ icon = 'info', children }) {
  return <p className="note"><Icon name={icon} size={18} />{children}</p>;
}

// Shared UI building blocks. Every screen is made from these, returning HTML strings.

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const P = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  insights: 'M4 20V11M10 20V5M16 20v-6M21 20H3',
  plan: 'M10 6h10M10 12h10M10 18h10M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5',
  history: 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',
  insole: 'M12 2.5c3.2 0 5 3 5 7 0 3-1.2 5-1.2 8 0 2.6-1.8 4-3.8 4s-3.8-1.4-3.8-4c0-3-1.2-5-1.2-8 0-4 1.8-7 5-7z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6',
  chevR: 'M9 6l6 6-6 6', chevL: 'M15 6l-6 6 6 6',
  check: 'M5 12.5l4.5 4.5L19 7', x: 'M6 6l12 12M18 6L6 18',
  play: 'M8 5v14l11-7z', pause: 'M8 5v14M16 5v14',
  bt: 'M7 7l10 10-5 5V2l5 5L7 17',
  alert: 'M12 3.5l9.5 17h-19zM12 10v4.5M12 17.5v.5',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5v.5',
  lock: 'M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  refresh: 'M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5',
  battery: 'M3 7h16v10H3zM21 10.5v3',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.2 2.2M15.5 15.5l2.2 2.2M6.3 17.7l2.2-2.2M15.5 8.5l2.2-2.2',
  walk: 'M13 5.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6zM9 21l3-7 3 3v5M7 12l3-4 4 1 3 3',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
};

export const icon = (name, size = 24, label = '') => {
  const filled = name === 'play';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}><path d="${P[name]}"/></svg>`;
};

/** Attributes string from an object: {action:'x', id:'y'} -> data-action="x" data-id="y" */
const data = (o = {}) => Object.entries(o).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');

export const button = (label, act, { variant = '', ic = '', block = false, disabled = false, type = 'button' } = {}) =>
  `<button type="${type}" class="btn ${variant} ${block ? 'block' : ''}" ${data(act)} ${disabled ? 'disabled' : ''}>${ic ? icon(ic, 20) : ''}${label}</button>`;

export const iconButton = (name, label, act) => `<button type="button" class="iconbtn" aria-label="${esc(label)}" ${data(act)}>${icon(name, 22)}</button>`;

export const link = (label, act) => `<button type="button" class="link" ${data(act)}>${label}${icon('chevR', 18)}</button>`;

export const headline = (dim, strong) => `<h1 class="headline"><span class="dim">${dim}</span>${strong}</h1>`;

/** Status pill. Always icon + words, never color alone. */
export function statusPill(kind, text) {
  const ic = { good: 'check', warn: 'alert', bad: 'alert', neutral: 'info' }[kind];
  return `<span class="pill ${kind}">${icon(ic, 16)}${esc(text)}</span>`;
}

export const tag = (text) => `<span class="pill tag">${esc(text)}</span>`;

export const progress = (pct, cls = '') => `<div class="bar ${cls}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><span style="width:${Math.min(100, pct)}%"></span></div>`;

export const toggle = (id, checked, label, { disabled = false, sub = '' } = {}) => `
  <label class="li" for="${id}">
    <span class="grow"><span>${label}</span>${sub ? `<br><span class="sub">${sub}</span>` : ''}</span>
    <input type="checkbox" role="switch" class="toggle" id="${id}" data-toggle="${id}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''}>
  </label>`;

export const seg = (options, value, act) => `<div class="seg" role="group">${options
  .map(([v, label]) => `<button type="button" aria-pressed="${v === value}" ${data({ ...act, value: v })}>${label}</button>`).join('')}</div>`;

export const sheet = (title, body, { closeAct = { action: 'close-sheet' }, label = title } = {}) => `
  <div class="scrim" ${data(closeAct)}></div>
  <section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}">
    <div class="grab"></div>
    <div class="sheet-head"><h2>${title}</h2>${iconButton('x', 'Close', closeAct)}</div>
    ${body}
  </section>`;

/* ---------- Charts (inline SVG) ---------- */

const W = 320;

/**
 * Single-series column chart. Hatched columns for the past, a solid column for the
 * highlighted one (today or the tapped bar). Each column is a tap target.
 */
export function columns({ id, values, labels, goal = null, highlight = -1, height = 150, labelEvery = 1, format = (v) => v }) {
  const top = 14, bottom = 24, left = 36;
  const max = Math.max(goal || 0, ...values, 1) * 1.08;
  const tick = niceStep(max);
  const ticks = []; for (let t = 0; t <= max; t += tick) ticks.push(t);
  const ih = height - top - bottom, iw = W - left;
  const band = iw / values.length, bw = Math.min(24, band - 4);
  const y = (v) => top + ih - (v / max) * ih;
  const pat = `hatch-${id}`;
  const bars = values.map((v, i) => {
    const x = left + i * band + (band - bw) / 2, h = Math.max(v ? 3 : 0, (v / max) * ih), r = Math.min(4, h / 2);
    const on = i === highlight;
    const path = h ? `M${x},${top + ih}V${top + ih - h + r}q0,-${r} ${r},-${r}h${bw - 2 * r}q${r},0 ${r},${r}V${top + ih}z` : '';
    return `<g>${path ? `<path d="${path}" style="fill:${on ? 'var(--ink)' : `url(#${pat})`};${on ? '' : 'stroke:var(--muted);stroke-width:1'}"/>` : ''}
      <rect x="${left + i * band}" y="${top}" width="${band}" height="${ih + bottom}" fill="transparent" data-action="bar" data-chart="${id}" data-i="${i}" style="cursor:pointer"><title>${esc(labels[i])}: ${esc(format(v))}</title></rect></g>`;
  }).join('');
  const xl = labels.map((l, i) => (i % labelEvery === 0 || i === highlight) ? `<text x="${left + i * band + band / 2}" y="${height - 6}" text-anchor="middle" style="${i === highlight ? 'fill:var(--ink);font-weight:600' : ''}">${esc(l)}</text>` : '').join('');
  const yl = ticks.map((t) => `<line class="grid" x1="${left}" x2="${W}" y1="${y(t)}" y2="${y(t)}"/><text x="${left - 6}" y="${y(t) + 4}" text-anchor="end">${compact(t)}</text>`).join('');
  const goalLine = goal ? `<line x1="${left}" x2="${W}" y1="${y(goal)}" y2="${y(goal)}" style="stroke:var(--accent-ink);stroke-width:1.5"/><text x="${W}" y="${y(goal) - 5}" text-anchor="end" style="fill:var(--accent-ink);font-weight:600;paint-order:stroke;stroke:var(--surface);stroke-width:4px">Goal ${compact(goal)}</text>` : '';
  return `<svg class="chart" viewBox="0 0 ${W} ${height}" role="img" aria-label="Column chart">
    <defs><pattern id="${pat}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" style="fill:var(--surface-2)"/><line x1="0" y1="0" x2="0" y2="6" style="stroke:var(--muted);stroke-width:1.6"/></pattern></defs>
    ${yl}${bars}${goalLine}${xl}</svg>`;
}

/** Two series side by side per slot (e.g. this week vs last week). */
export function pairedColumns({ id, a, b, labels, height = 160 }) {
  const top = 10, bottom = 24, left = 36;
  const max = Math.max(...a, ...b, 1) * 1.08, tick = niceStep(max);
  const ticks = []; for (let t = 0; t <= max; t += tick) ticks.push(t);
  const ih = height - top - bottom, iw = W - left, band = iw / labels.length, bw = Math.min(14, (band - 8) / 2);
  const y = (v) => top + ih - (v / max) * ih;
  const pat = `hatch-${id}`;
  const col = (x, v, fill) => { const h = (v / max) * ih; if (!h) return ''; const r = Math.min(4, h / 2); return `<path d="M${x},${top + ih}V${top + ih - h + r}q0,-${r} ${r},-${r}h${bw - 2 * r}q${r},0 ${r},${r}V${top + ih}z" style="fill:${fill}"/>`; };
  const g = labels.map((l, i) => {
    const x0 = left + i * band + (band - (bw * 2 + 2)) / 2;
    return `${col(x0, b[i], `url(#${pat})`)}${col(x0 + bw + 2, a[i], 'var(--ink)')}
      <rect x="${left + i * band}" y="${top}" width="${band}" height="${ih + bottom}" fill="transparent" data-action="bar" data-chart="${id}" data-i="${i}" style="cursor:pointer"><title>${esc(l)}</title></rect>
      <text x="${left + i * band + band / 2}" y="${height - 6}" text-anchor="middle">${esc(l)}</text>`;
  }).join('');
  const yl = ticks.map((t) => `<line class="grid" x1="${left}" x2="${W}" y1="${y(t)}" y2="${y(t)}"/><text x="${left - 6}" y="${y(t) + 4}" text-anchor="end">${compact(t)}</text>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${height}" role="img" aria-label="Paired column chart">
    <defs><pattern id="${pat}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" style="fill:var(--surface-2)"/><line x1="0" y1="0" x2="0" y2="6" style="stroke:var(--muted);stroke-width:1.6"/></pattern></defs>
    ${yl}${g}</svg>`;
}

/** Line of the left-foot share over time, with the 50% "even" reference. */
export function shareLine({ id, values, labels, height = 140, selected = -1 }) {
  const top = 12, bottom = 24, left = 36, lo = 40, hi = 60;
  const ih = height - top - bottom, iw = W - left - 8;
  const pts = values.map((v, i) => [left + (values.length === 1 ? iw / 2 : (i / (values.length - 1)) * iw), top + ih - ((v - lo) / (hi - lo)) * ih]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
  const last = selected >= 0 ? selected : pts.length - 1;
  const yv = (v) => top + ih - ((v - lo) / (hi - lo)) * ih;
  const hits = pts.map((p, i) => `<rect x="${p[0] - iw / values.length / 2}" y="${top}" width="${iw / values.length}" height="${ih}" fill="transparent" data-action="bar" data-chart="${id}" data-i="${i}"><title>${esc(labels[i])}: left ${values[i]}%</title></rect>`).join('');
  const xl = labels.map((l, i) => (i === 0 || i === labels.length - 1) ? `<text x="${pts[i][0]}" y="${height - 6}" text-anchor="${i ? 'end' : 'start'}">${esc(l)}</text>` : '').join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${height}" role="img" aria-label="Left foot share over time">
    ${[40, 50, 60].map((t) => `<line class="grid" x1="${left}" x2="${W}" y1="${yv(t)}" y2="${yv(t)}"/><text x="${left - 6}" y="${yv(t) + 4}" text-anchor="end">${t}%</text>`).join('')}
    <text x="${left + 4}" y="${yv(50) - 6}" style="font-weight:600">Even (50%)</text>
    <path d="${d}" fill="none" style="stroke:var(--series-left);stroke-width:2;stroke-linejoin:round;stroke-linecap:round"/>
    <line x1="${pts[last][0]}" x2="${pts[last][0]}" y1="${top}" y2="${top + ih}" style="stroke:var(--muted);stroke-width:1"/>
    <circle cx="${pts[last][0]}" cy="${pts[last][1]}" r="5" style="fill:var(--series-left);stroke:var(--surface);stroke-width:2"/>
    ${xl}${hits}</svg>`;
}

/**
 * Pressure map for one foot: 4 sensor zones (heel, outer midfoot, ball, big toe),
 * sized and shaded by the share of load. Values are also printed under the map.
 */
export function footMap(zones, side) {
  const color = side === 'left' ? 'var(--series-left)' : 'var(--series-right)';
  const flip = side === 'right' ? 'transform="translate(100 0) scale(-1 1)"' : '';
  const z = [['toe', 36, 30], ['ball', 52, 62], ['outer', 66, 118], ['heel', 52, 168]];
  const dots = z.map(([k, x, y]) => { const v = zones[k]; return `<circle cx="${x}" cy="${y}" r="${7 + v * 0.42}" style="fill:${color};opacity:${(0.25 + v / 60).toFixed(2)}"/>`; }).join('');
  return `<svg viewBox="0 0 100 200" role="img" aria-label="${side} foot pressure: heel ${zones.heel}%, outer midfoot ${zones.outer}%, ball ${zones.ball}%, big toe ${zones.toe}%">
    <g ${flip}><path d="M48 6c18 0 30 16 30 44 0 20-6 34-8 52-2 16 6 30 6 50 0 26-12 42-28 42S20 178 20 156c0-22 6-34 4-52-2-18-10-30-10-52C14 22 30 6 48 6z" style="fill:var(--surface);stroke:var(--line);stroke-width:2"/>${dots}</g></svg>`;
}

export function ring(pct, centerHtml) {
  const r = 58, c = 2 * Math.PI * r, p = Math.min(pct, 100) / 100;
  return `<div class="ring"><svg width="132" height="132" viewBox="0 0 132 132" aria-hidden="true">
    <circle cx="66" cy="66" r="${r}" fill="none" style="stroke:color-mix(in srgb, var(--ink) 10%, transparent);stroke-width:10"/>
    <circle cx="66" cy="66" r="${r}" fill="none" stroke-linecap="round" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" style="stroke:var(--ink);stroke-width:10"/></svg>
    <div class="c">${centerHtml}</div></div>`;
}

function niceStep(max) {
  const raw = max / 3, mag = 10 ** Math.floor(Math.log10(raw)), n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
}
const compact = (v) => (v >= 10000 ? `${Math.round(v / 1000)}K` : Math.round(v).toLocaleString('en-US'));

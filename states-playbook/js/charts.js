// Charts drawn as plain SVG/HTML. Positions use percentages or a viewBox so every chart is responsive
// without re-rendering, and text stays readable on phones. Colours come from CSS variables (see style.css).
import { esc, fmtCrore } from './util.js';

/* ---------- Tile maps ---------- */

// Idea map colours by role. 'band' sits on the indigo hero; 'plain' sits on the white page.
const ROLE = {
  band: {
    none: { fill: 'rgba(255,255,255,.10)', ink: 'rgba(255,255,255,.62)' },
    origin: { fill: '#ffffff', ink: '#1d2668' },
    copied: { fill: '#f2b233', ink: '#141729' },
    arc: '#f2b233',
    ring: '#ffffff',
  },
  plain: {
    none: { fill: 'var(--bin0)', ink: 'var(--bin0-ink)', stroke: 'var(--line)' },
    origin: { fill: 'var(--indigo)', ink: 'var(--indigo-ink)' },
    copied: { fill: 'var(--turmeric)', ink: '#141729' },
    arc: 'var(--m-turmeric)',
    ring: 'var(--indigo)',
  },
};

function grid(states, size, gap) {
  const cols = Math.max(...states.map((s) => s.col)) + 1;
  const rows = Math.max(...states.map((s) => s.row)) + 1;
  const step = size + gap;
  return {
    W: cols * step - gap,
    H: rows * step - gap,
    x: (s) => s.col * step,
    y: (s) => s.row * step,
    cx: (s) => s.col * step + size / 2,
    cy: (s) => s.row * step + size / 2,
  };
}

const tileLabel = (s, g, size, c) => `<text x="${g.x(s) + size / 2}" y="${g.y(s) + size / 2 + 4.5}" text-anchor="middle" fill="${c.ink}">${esc(s.code)}</text>`;

function tile(s, g, size, c, { selected = false, interactive = false, tip = '', aria = '', labelsApart = false } = {}) {
  const x = g.x(s);
  const y = g.y(s);
  const attrs = interactive
    ? `tabindex="0" role="button" data-code="${esc(s.code)}" aria-label="${esc(aria || s.name)}"`
    : `data-code="${esc(s.code)}"`;
  return `
    <g class="tile-g${selected ? ' selected' : ''}" ${attrs} data-tip="${esc(tip || s.name)}">
      <rect class="t" x="${x}" y="${y}" width="${size}" height="${size}" rx="${Math.round(size * 0.16)}" fill="${c.fill}"${c.stroke ? ` stroke="${c.stroke}"` : ''}/>
      ${labelsApart ? '' : tileLabel(s, g, size, c)}
    </g>`;
}

// A curved path from one tile to another, trimmed so it starts and ends at the tile edges.
function arcPath(a, b, g, size) {
  const x1 = g.cx(a); const y1 = g.cy(a); const x2 = g.cx(b); const y2 = g.cy(b);
  const dx = x2 - x1; const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len; let ny = dx / len;
  if (ny > 0 || (ny === 0 && nx < 0)) { nx = -nx; ny = -ny; } // always bow upwards
  const bend = Math.min(len * 0.28, 120);
  const qx = (x1 + x2) / 2 + nx * bend;
  const qy = (y1 + y2) / 2 + ny * bend;
  const half = size / 2 + 3;
  const inside = (px, py, s) => Math.abs(px - g.cx(s)) < half && Math.abs(py - g.cy(s)) < half;
  const pts = [];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64;
    const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * qx + t * t * x2;
    const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * qy + t * t * y2;
    if (!inside(px, py, a) && !inside(px, py, b)) pts.push([px, py]);
  }
  if (pts.length < 2) return null;
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const d = `M${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L')}`;
  return { d, L: Math.ceil(L), end: pts[pts.length - 1], dist: len };
}

/**
 * The "ideas travel" map: the origin state, the states that copied the idea, and arcs between them.
 * opts: { origin, adopters:[codes], theme:'band'|'plain', size, gap, animate, label }
 */
export function ideaMap(states, { origin = '', adopters = [], theme = 'band', size = 56, gap = 6, animate = true, label = '', nameOf = (c) => c } = {}) {
  const T = ROLE[theme] || ROLE.band;
  const g = grid(states, size, gap);
  const byCode = new Map(states.map((s) => [s.code, s]));
  const set = new Set(adopters);
  const tiles = states.map((s) => {
    const role = s.code === origin ? 'origin' : set.has(s.code) ? 'copied' : 'none';
    const tip = role === 'origin' ? `${s.name}: started here` : role === 'copied' ? `${s.name}: has its own version` : `${s.name}: not yet`;
    return tile(s, g, size, T[role], { tip, labelsApart: true });
  }).join('');
  const labels = states.map((s) => tileLabel(s, g, size, T[s.code === origin ? 'origin' : set.has(s.code) ? 'copied' : 'none'])).join('');
  const o = byCode.get(origin);
  let arcs = '';
  let ring = '';
  if (o) {
    const paths = adopters.map((c) => byCode.get(c)).filter(Boolean)
      .map((s) => arcPath(o, s, g, size)).filter(Boolean)
      .sort((p, q) => p.dist - q.dist);
    arcs = paths.map((p, i) => `
      <path class="arc" d="${p.d}" stroke="${T.arc}" stroke-width="${theme === 'band' ? 3 : 2.5}" style="--len:${p.L};--d:${(0.15 + i * 0.12).toFixed(2)}s"/>
      <circle class="arc-end" cx="${p.end[0].toFixed(1)}" cy="${p.end[1].toFixed(1)}" r="4" fill="${T.arc}" style="--d:${(0.9 + i * 0.12).toFixed(2)}s"/>`).join('');
    ring = `<rect class="pulse" x="${g.x(o) - 4}" y="${g.y(o) - 4}" width="${size + 8}" height="${size + 8}" rx="${Math.round(size * 0.2)}" fill="none" stroke="${T.ring}" stroke-width="3"/>`;
  }
  const aria = label || (o
    ? `Map: started in ${o.name}${adopters.length ? `; ${adopters.length} other state${adopters.length === 1 ? ' has' : 's have'} a version: ${adopters.map(nameOf).join(', ')}` : '; no other state has a version yet'}.`
    : 'Tile map of India’s states and union territories');
  return `<svg class="ideamap ${animate ? 'animate' : 'static'}" viewBox="-6 -6 ${g.W + 12} ${g.H + 12}" role="img" aria-label="${esc(aria)}">
    <g>${tiles}</g>${ring}<g>${arcs}</g><g aria-hidden="true" style="pointer-events:none">${labels}</g>
  </svg>`;
}

/** Sequential bins for the "My state" map: returns {fill, ink}. */
export function seqColor(n) {
  if (n <= 0) return { fill: 'var(--bin0)', ink: 'var(--bin0-ink)', stroke: 'var(--line)' };
  if (n <= 1) return { fill: 'var(--bin1)', ink: 'var(--bin1-ink)' };
  if (n <= 3) return { fill: 'var(--bin2)', ink: 'var(--bin2-ink)' };
  if (n <= 5) return { fill: 'var(--bin3)', ink: 'var(--bin3-ink)' };
  return { fill: 'var(--bin4)', ink: 'var(--bin4-ink)' };
}
export const SEQ_LEGEND = [
  { label: 'None yet', n: 0 },
  { label: '1', n: 1 },
  { label: '2–3', n: 3 },
  { label: '4–5', n: 5 },
  { label: '6 or more', n: 6 },
];

/** Clickable tile map coloured by a count. valueOf(code) -> {n, tip, aria} */
export function cartogram(states, valueOf, { selected = '', size = 56, gap = 6 } = {}) {
  const g = grid(states, size, gap);
  const tiles = states.map((s) => {
    const v = valueOf(s.code);
    return tile(s, g, size, seqColor(v.n), { selected: s.code === selected, interactive: true, tip: v.tip, aria: v.aria });
  }).join('');
  return `<svg class="ideamap static cartogram" viewBox="-6 -6 ${g.W + 12} ${g.H + 12}" role="group" aria-label="Map of India’s states and union territories. Choose a state.">${tiles}</svg>`;
}

/* ---------- Gap between states ---------- */

/**
 * One row per indicator. Better is always to the right, so every row reads the same way.
 * gaps: [{label, plain, unit, unit_suffix, better:'lower'|'higher', india, best:{state,value}, worst:{state,value}, year, source}]
 */
export function gapChart(gaps) {
  const rows = gaps.map((g) => {
    const vals = [g.best.value, g.worst.value, g.india];
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    const span = hi - lo || 1;
    const pos = (v) => {
      const t = (v - lo) / span;
      return 6 + (g.better === 'lower' ? 1 - t : t) * 88;
    };
    const xb = pos(g.best.value);
    const xw = pos(g.worst.value);
    const xi = pos(g.india);
    const fmt = (v) => `${esc(g.unit_prefix || '')}${Number(v).toLocaleString('en-IN')}${esc(g.unit_suffix || '')}`;
    const tip = (who, v) => esc(`${who}: ${g.unit_prefix || ''}${Number(v).toLocaleString('en-IN')}${g.unit_suffix || ''} ${g.unit} (${g.year})`);
    const src = safeLink(g.source?.url, g.source?.label || g.source?.publisher || 'Source');
    const dot = (x, fill, t) => `
      <g data-tip="${t}" tabindex="0">
        <circle cx="${x}%" cy="34" r="14" fill="transparent"/>
        <circle cx="${x}%" cy="34" r="8" fill="${fill}" stroke="var(--bg)" stroke-width="2"/>
      </g>`;
    return `
      <div class="gap-row">
        <div class="gap-label">
          <strong>${esc(g.label)}</strong>
          <span>${esc(g.plain || g.unit)} · ${esc(g.year)} · ${src}</span>
        </div>
        <svg class="gap-svg" height="72" role="img" aria-label="${esc(`${g.label}: best ${g.best.state} ${g.best.value}, India ${g.india}, lowest ${g.worst.state} ${g.worst.value}`)}">
          <line x1="${xw}%" x2="${xb}%" y1="34" y2="34" stroke="var(--m-axis)" stroke-width="3" stroke-linecap="round"/>
          ${dot(xw, 'var(--m-kumkum)', tip(`Lowest: ${g.worst.state}`, g.worst.value))}
          ${dot(xb, 'var(--m-indigo)', tip(`Best: ${g.best.state}`, g.best.value))}
          ${dot(xi, 'var(--ink)', tip('India', g.india))}
          <text x="${xi}%" y="14" text-anchor="middle" class="lbl">India ${fmt(g.india)}</text>
          <text x="${Math.max(xw - 1.5, 0)}%" y="66" text-anchor="start">${esc(g.worst.state)} ${fmt(g.worst.value)}</text>
          <text x="${Math.min(xb + 1.5, 100)}%" y="66" text-anchor="end" class="lbl">${esc(g.best.state)} ${fmt(g.best.value)}</text>
        </svg>
      </div>`;
  }).join('');
  return `
    <div class="legend" aria-hidden="true">
      <span><i class="sw" style="background:var(--m-indigo)"></i>Best state</span>
      <span><i class="sw" style="background:var(--ink)"></i>All of India</span>
      <span><i class="sw" style="background:var(--m-kumkum)"></i>Lowest state</span>
      <span><b>Better is always to the right →</b></span>
    </div>
    <div class="gap-rows">${rows}</div>`;
}

function safeLink(url, text) {
  const u = String(url || '');
  return /^https?:\/\//i.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(text)}</a>` : '';
}

/* ---------- Precedents ---------- */

/** State year → national year, one row each, oldest first. */
export function dumbbellChart(items) {
  const sorted = [...items].sort((a, b) => a.state_year - b.state_year);
  const minY = Math.floor((Math.min(...sorted.map((d) => d.state_year)) - 2) / 10) * 10;
  const maxY = Math.max(2030, Math.ceil(Math.max(...sorted.map((d) => d.national_year)) / 10) * 10);
  const x = (y) => 3 + ((y - minY) / (maxY - minY)) * 94;
  const ticks = [];
  for (let y = minY; y <= maxY; y += 10) ticks.push(y);
  const axis = `
    <div class="db-row db-axis" aria-hidden="true">
      <div></div>
      <svg height="24">${ticks.map((t) => `<text x="${x(t)}%" y="16" text-anchor="middle">${t}</text>`).join('')}</svg>
    </div>`;
  const rows = sorted.map((d) => {
    const lag = d.national_year - d.state_year;
    const tip = esc(`${d.state}: ${d.state_scheme} (${d.state_year}) → ${d.national_scheme} (${d.national_year}), ${lag} years later`);
    return `
      <a class="db-row" href="#/precedents?focus=${esc(d.id)}" data-tip="${tip}">
        <div class="db-label"><strong>${esc(d.state_scheme)}</strong> <span class="muted">→ ${esc(d.national_scheme)}</span></div>
        <svg height="30" aria-label="${tip}" role="img">
          ${ticks.map((t) => `<line x1="${x(t)}%" x2="${x(t)}%" y1="0" y2="30" class="grid"/>`).join('')}
          <line x1="${x(d.state_year)}%" x2="${x(d.national_year)}%" y1="15" y2="15" stroke="var(--m-axis)" stroke-width="3" stroke-linecap="round"/>
          <circle cx="${x(d.state_year)}%" cy="15" r="7" fill="var(--m-indigo)" stroke="var(--bg)" stroke-width="2"/>
          <circle cx="${x(d.national_year)}%" cy="15" r="7" fill="var(--m-turmeric)" stroke="var(--bg)" stroke-width="2"/>
        </svg>
      </a>`;
  }).join('');
  return `
    <div class="legend" aria-hidden="true">
      <span><i class="sw" style="background:var(--m-indigo)"></i>A state starts it</span>
      <span><i class="sw" style="background:var(--m-turmeric)"></i>All of India gets a version</span>
    </div>
    <div class="db">${axis}${rows}</div>`;
}

/* ---------- Cost bars ---------- */

/** Horizontal bars for yearly cost by policy (₹ crore). items: [{label, value, href}] */
export function costBars(items) {
  if (!items.length) return '';
  const max = Math.max(...items.map((d) => Math.abs(d.value)));
  const hasSaving = items.some((d) => d.value < 0);
  const rows = items.map((d) => {
    const w = max ? (Math.abs(d.value) / max) * 100 : 0;
    const saving = d.value < 0;
    const val = `${saving ? 'saves ' : ''}${fmtCrore(Math.abs(d.value))}`;
    return `
      <div class="bar-row" data-tip="${esc(`${d.label}: ${val} a year`)}">
        <div class="bar-label">${d.href ? `<a href="${esc(d.href)}">${esc(d.label)}</a>` : esc(d.label)}</div>
        <div class="bar-track"><div class="bar${saving ? ' saving' : ''}" style="width:${Math.max(w, 1).toFixed(1)}%"></div></div>
        <div class="bar-value">${val}</div>
      </div>`;
  }).join('');
  const legend = hasSaving
    ? `<div class="legend" aria-hidden="true"><span><i class="sw" style="background:var(--m-indigo)"></i>Costs money each year</span><span><i class="sw" style="background:var(--green)"></i>Saves money each year</span></div>`
    : '';
  return `${legend}<div class="bars">${rows}</div>`;
}

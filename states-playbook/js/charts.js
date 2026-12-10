// Charts drawn as plain SVG/HTML. Positions use percentages so every chart is responsive
// without re-rendering, and text stays at a readable size on phones.
import { esc, fmtCrore } from './util.js';

/**
 * "Gap between states": one row per indicator. Better is always to the right, so every row reads the same way.
 * gaps: [{label, unit, better:'lower'|'higher', india, best:{state,value}, worst:{state,value}, year, source}]
 */
export function gapChart(gaps) {
  const rows = gaps.map((g) => {
    const vals = [g.best.value, g.worst.value, g.india];
    let lo = Math.min(...vals);
    let hi = Math.max(...vals);
    const span = hi - lo || 1;
    lo -= span * 0.02;
    hi += span * 0.02;
    // Map so that "better" is on the right.
    const pos = (v) => {
      const t = (v - lo) / (hi - lo);
      const r = g.better === 'lower' ? 1 - t : t;
      return 10 + r * 80; // keep 10% padding each side for labels
    };
    const xb = pos(g.best.value);
    const xw = pos(g.worst.value);
    const xi = pos(g.india);
    const fmt = (v) => `${Number(v).toLocaleString('en-IN')}${g.unit_suffix ? esc(g.unit_suffix) : ''}`;
    const tip = (who, v) => esc(`${who}: ${Number(v).toLocaleString('en-IN')} ${g.unit} (${g.year})`);
    const src = g.source?.url ? `<a href="${esc(g.source.url)}" target="_blank" rel="noopener">${esc(g.source.publisher || 'Source')}</a>` : '';
    return `
      <div class="gap-row">
        <div class="gap-label">
          <strong>${esc(g.label)}</strong>
          <span class="muted small">${esc(g.unit)} · ${esc(g.year)} · ${src}</span>
        </div>
        <svg class="gap-svg" height="64" role="img" aria-label="${esc(`${g.label}: best ${g.best.state} ${g.best.value}, India ${g.india}, worst ${g.worst.state} ${g.worst.value}`)}">
          <line x1="${xw}%" x2="${xb}%" y1="30" y2="30" stroke="var(--c-axis)" stroke-width="2" stroke-linecap="round"/>
          <g data-tip="${tip(`Lowest: ${g.worst.state}`, g.worst.value)}" tabindex="0">
            <circle cx="${xw}%" cy="30" r="9" fill="transparent"/>
            <circle cx="${xw}%" cy="30" r="6" fill="var(--c-s2)" stroke="var(--c-surface)" stroke-width="2"/>
          </g>
          <g data-tip="${tip('India', g.india)}" tabindex="0">
            <circle cx="${xi}%" cy="30" r="9" fill="transparent"/>
            <circle cx="${xi}%" cy="30" r="6" fill="var(--c-s1)" stroke="var(--c-surface)" stroke-width="2"/>
          </g>
          <g data-tip="${tip(`Best: ${g.best.state}`, g.best.value)}" tabindex="0">
            <circle cx="${xb}%" cy="30" r="9" fill="transparent"/>
            <circle cx="${xb}%" cy="30" r="6" fill="var(--c-s3)" stroke="var(--c-surface)" stroke-width="2"/>
          </g>
          <text x="${xi}%" y="14" text-anchor="middle" class="lbl">India ${fmt(g.india)}</text>
          <text x="${xw - 1}%" y="56" text-anchor="start">${esc(g.worst.state)} ${fmt(g.worst.value)}</text>
          <text x="${xb + 1}%" y="56" text-anchor="end">${esc(g.best.state)} ${fmt(g.best.value)}</text>
        </svg>
      </div>`;
  }).join('');
  return `
    <div class="legend" aria-hidden="true">
      <span><i class="sw" style="background:var(--c-s3)"></i>Best state</span>
      <span><i class="sw" style="background:var(--c-s1)"></i>India</span>
      <span><i class="sw" style="background:var(--c-s2)"></i>Lowest state</span>
      <span class="muted">Better is always to the right →</span>
    </div>
    <div class="gap-rows">${rows}</div>`;
}

/**
 * Precedents: state year → national year, one row each, sorted by state year.
 */
export function dumbbellChart(items) {
  const sorted = [...items].sort((a, b) => a.state_year - b.state_year);
  const minY = Math.floor((Math.min(...sorted.map((d) => d.state_year)) - 2) / 10) * 10;
  const maxY = 2030;
  const x = (y) => 2 + ((y - minY) / (maxY - minY)) * 96;
  const ticks = [];
  for (let y = minY; y <= maxY; y += 10) ticks.push(y);
  const axis = `
    <div class="db-row db-axis" aria-hidden="true">
      <div></div>
      <svg height="22">${ticks.map((t) => `<text x="${x(t)}%" y="14" text-anchor="middle">${t}</text>`).join('')}</svg>
    </div>`;
  const rows = sorted.map((d) => {
    const lag = d.national_year - d.state_year;
    const tip = esc(`${d.state} · ${d.state_scheme} (${d.state_year}) → ${d.national_scheme} (${d.national_year}) · ${lag} years`);
    return `
      <a class="db-row" href="#/precedents?focus=${esc(d.id)}" data-tip="${tip}">
        <div class="db-label"><strong>${esc(d.state_scheme)}</strong> <span class="muted">→ ${esc(d.national_scheme)}</span></div>
        <svg height="26" aria-label="${tip}" role="img">
          ${ticks.map((t) => `<line x1="${x(t)}%" x2="${x(t)}%" y1="0" y2="26" class="grid"/>`).join('')}
          <line x1="${x(d.state_year)}%" x2="${x(d.national_year)}%" y1="13" y2="13" stroke="var(--c-axis)" stroke-width="2" stroke-linecap="round"/>
          <circle cx="${x(d.state_year)}%" cy="13" r="5.5" fill="var(--c-s1)" stroke="var(--c-surface)" stroke-width="2"/>
          <circle cx="${x(d.national_year)}%" cy="13" r="5.5" fill="var(--c-s2)" stroke="var(--c-surface)" stroke-width="2"/>
        </svg>
      </a>`;
  }).join('');
  return `
    <div class="legend" aria-hidden="true">
      <span><i class="sw" style="background:var(--c-s1)"></i>State launches it</span>
      <span><i class="sw" style="background:var(--c-s2)"></i>National version</span>
    </div>
    <div class="db">${axis}${rows}${axis}</div>`;
}

/** Sequential bins for the cartogram: returns {fill, ink}. Ink per bin flips in dark mode (see --binN-ink in CSS). */
export function seqColor(n) {
  if (n <= 0) return { fill: 'var(--surface-2)', ink: 'var(--ink-3)', step: 0 };
  if (n <= 1) return { fill: 'var(--bin1)', ink: 'var(--bin1-ink)', step: 1 };
  if (n <= 3) return { fill: 'var(--bin2)', ink: 'var(--bin2-ink)', step: 2 };
  if (n <= 5) return { fill: 'var(--bin3)', ink: 'var(--bin3-ink)', step: 3 };
  return { fill: 'var(--bin4)', ink: 'var(--bin4-ink)', step: 4 };
}
export const SEQ_LEGEND = [
  { label: 'None recorded', n: 0 },
  { label: '1', n: 1 },
  { label: '2–3', n: 3 },
  { label: '4–5', n: 5 },
  { label: '6+', n: 6 },
];

/**
 * Tile-grid cartogram. states: [{code,name,col,row}], valueOf(code) -> {n, tip, fill?, ink?}.
 */
export function cartogram(states, valueOf, { selected = '', size = 58, gap = 4, interactive = true } = {}) {
  const cols = Math.max(...states.map((s) => s.col)) + 1;
  const rows = Math.max(...states.map((s) => s.row)) + 1;
  const W = cols * (size + gap);
  const H = rows * (size + gap);
  const tiles = states.map((s) => {
    const v = valueOf(s.code);
    const c = v.fill ? { fill: v.fill, ink: v.ink } : seqColor(v.n);
    const xx = s.col * (size + gap);
    const yy = s.row * (size + gap);
    const attrs = interactive
      ? `tabindex="0" role="button" data-code="${s.code}" aria-label="${esc(v.aria || s.name)}"`
      : `aria-hidden="true"`;
    return `
      <g class="tile-g ${selected === s.code ? 'selected' : ''}" ${attrs} data-tip="${esc(v.tip || s.name)}">
        <rect x="${xx}" y="${yy}" width="${size}" height="${size}" rx="7" fill="${c.fill}"/>
        <text x="${xx + size / 2}" y="${yy + size / 2 + 4}" text-anchor="middle" fill="${c.ink}">${s.code}</text>
      </g>`;
  }).join('');
  return `<svg class="cartogram" viewBox="-2 -2 ${W + 2} ${H + 2}" role="${interactive ? 'group' : 'img'}" aria-label="Tile map of Indian states and union territories">${tiles}</svg>`;
}

/** Horizontal bars for cost by policy (₹ crore). items: [{label, value, href}] */
export function costBars(items) {
  if (!items.length) return '';
  const max = Math.max(...items.map((d) => Math.abs(d.value)));
  const hasSaving = items.some((d) => d.value < 0);
  const rows = items.map((d) => {
    const w = max ? (Math.abs(d.value) / max) * 100 : 0;
    const saving = d.value < 0;
    const tip = esc(`${d.label}: ${saving ? 'saves ' : ''}${fmtCrore(Math.abs(d.value))} a year`);
    return `
      <div class="bar-row" data-tip="${tip}">
        <div class="bar-label">${esc(d.label)}</div>
        <div class="bar-track">
          <div class="bar ${saving ? 'saving' : ''}" style="width:${Math.max(w * 0.7, 0.6)}%"></div>
          <span class="bar-value">${saving ? 'saves ' : ''}${fmtCrore(Math.abs(d.value))}</span>
        </div>
      </div>`;
  }).join('');
  const legend = hasSaving
    ? `<div class="legend" aria-hidden="true"><span><i class="sw" style="background:var(--c-s1)"></i>Annual cost</span><span><i class="sw" style="background:var(--c-s3)"></i>Annual saving</span></div>`
    : '';
  return `${legend}<div class="bars">${rows}</div>`;
}

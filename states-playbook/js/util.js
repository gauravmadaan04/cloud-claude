// Small helpers shared by every view. No dependencies.

/** Escape text for safe insertion into HTML. All data strings go through this. */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Only allow http(s) links from data files. */
export function safeUrl(url) {
  const u = String(url ?? '').trim();
  return /^https?:\/\//i.test(u) ? u : '';
}

const inFmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const inFmt1 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });

export const fmtInt = (n) => inFmt.format(Math.round(Number(n) || 0));

/** Indian notation for counts of people / things: 4.2 crore, 12.5 lakh, 8,400. */
export function fmtCount(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '–';
  const a = Math.abs(v);
  if (a >= 1e7) return `${trim(v / 1e7, a >= 1e9 ? 0 : 1)} crore`;
  if (a >= 1e5) return `${trim(v / 1e5, 1)} lakh`;
  return inFmt.format(Math.round(v));
}

/** Rupee amounts given in crore: ₹1.2 lakh crore, ₹3,450 crore, ₹40 crore. */
export function fmtCrore(cr) {
  const v = Number(cr);
  if (!Number.isFinite(v)) return '–';
  const a = Math.abs(v);
  const sign = v < 0 ? '−' : '';
  if (a >= 1e5) return `${sign}₹${trim(a / 1e5, 2)} lakh crore`;
  if (a >= 100) return `${sign}₹${inFmt.format(Math.round(a))} crore`;
  return `${sign}₹${inFmt1.format(a)} crore`;
}

export function fmtRupees(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '–';
  return `₹${inFmt.format(Math.round(v))}`;
}

export function fmtPct(x, digits = 1) {
  const v = Number(x);
  if (!Number.isFinite(v)) return '–';
  if (v !== 0 && Math.abs(v) < 0.01) return '<0.01%';
  return `${v.toFixed(digits).replace(/\.0+$/, '')}%`;
}

function trim(x, digits) {
  return x.toFixed(digits).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
}

export function slug(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function median(arr) {
  const a = [...arr].filter(Number.isFinite).sort((x, y) => x - y);
  if (!a.length) return NaN;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

export function uniq(arr) {
  return [...new Set(arr)];
}

/** Parse "#/route/arg?x=1&y=2" into { parts: ['route','arg'], params: URLSearchParams }. */
export function parseHash(hash) {
  const h = (hash || '').replace(/^#\/?/, '');
  const [path, query = ''] = h.split('?');
  return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), params: new URLSearchParams(query) };
}

/** Replace the hash's query without triggering a re-route. */
export function setQuery(route, params) {
  const q = params.toString();
  history.replaceState(null, '', `#/${route}${q ? `?${q}` : ''}`);
}

export function download(filename, text, type = 'text/plain') {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

export function toCsv(rows) {
  const cell = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(cell).join(',')).join('\n');
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

/* Tooltip: any element with data-tip shows it on hover and keyboard focus. */
let tipEl;
export function initTooltips() {
  tipEl = document.querySelector('.tooltip');
  const show = (el, x, y) => {
    const text = el.getAttribute('data-tip');
    if (!text) return;
    tipEl.innerHTML = text; // data-tip values are built from escaped strings only
    tipEl.hidden = false;
    place(x, y);
  };
  const place = (x, y) => {
    const r = tipEl.getBoundingClientRect();
    let left = x + 14;
    let top = y + 14;
    if (left + r.width > window.innerWidth - 8) left = x - r.width - 14;
    if (top + r.height > window.innerHeight - 8) top = y - r.height - 14;
    tipEl.style.left = `${Math.max(8, left)}px`;
    tipEl.style.top = `${Math.max(8, top)}px`;
  };
  const hide = () => { tipEl.hidden = true; };
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest?.('[data-tip]');
    if (el) show(el, e.clientX, e.clientY);
  });
  document.addEventListener('pointermove', (e) => {
    if (!tipEl.hidden && e.target.closest?.('[data-tip]')) place(e.clientX, e.clientY);
  });
  document.addEventListener('pointerout', (e) => {
    if (e.target.closest?.('[data-tip]')) hide();
  });
  document.addEventListener('focusin', (e) => {
    const el = e.target.closest?.('[data-tip]');
    if (el) {
      const r = el.getBoundingClientRect();
      show(el, r.left + r.width / 2, r.bottom);
    }
  });
  document.addEventListener('focusout', hide);
  window.addEventListener('scroll', hide, { passive: true });
}

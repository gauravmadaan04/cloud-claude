// India States Playbook: a static, dependency-free single-page app.
// Routes: #/  #/playbook  #/policy/<id>  #/impact  #/states[/<code>]  #/precedents  #/method  #/contribute
import {
  esc, safeUrl, fmtInt, fmtCount, fmtCrore, fmtRupees, fmtPct, median, uniq,
  parseHash, setQuery, download, toCsv, copyText, initTooltips,
} from './util.js';
import { gapChart, dumbbellChart, cartogram, costBars, seqColor, SEQ_LEGEND } from './charts.js';
import { REPO_URL, DEFAULT_REPLICATION } from './config.js';

const EV = {
  A: { rank: 0, label: 'Causal study', long: 'Peer-reviewed causal study (randomised trial, difference-in-differences, regression discontinuity or similar)' },
  B: { rank: 1, label: 'Evaluated', long: 'Official or independent evaluation, or strong data with a before-after and a comparison group' },
  C: { rank: 2, label: 'Reported', long: 'Administrative or reported figures: plausible, but not proof that the policy caused the change' },
  Mixed: { rank: 3, label: 'Contested', long: 'Credible studies disagree, or the results are contested' },
};
const NAT = {
  none: 'No national scheme',
  partial: 'Partly national',
  'national-weaker': 'National version is weaker',
};
const NAT_LONG = {
  none: 'There is no national scheme that does this.',
  partial: 'Some central support or guidance exists, but it is not universal.',
  'national-weaker': 'A national scheme exists, but it is clearly weaker than the state model.',
};
const SECTOR_ORDER = [
  'Health', 'Education', 'Nutrition & Food', 'Women & Safety', 'Mobility', 'Agriculture', 'Water',
  'Energy & Climate', 'Governance', 'Urban & Sanitation', 'Disaster Resilience', 'Jobs & Livelihoods', 'Social Protection',
];
const COST_BANDS = {
  saves: { label: 'Saves money', test: (c) => c != null && c < 0 },
  low: { label: 'Under ₹1,000 crore a year', test: (c) => c != null && c >= 0 && c < 1000 },
  mid: { label: '₹1,000–10,000 crore a year', test: (c) => c != null && c >= 1000 && c <= 10000 },
  high: { label: 'Over ₹10,000 crore a year', test: (c) => c != null && c > 10000 },
  unknown: { label: 'Not costed', test: (c) => c == null },
};

const D = { policies: [], precedents: [], context: {}, states: [], byId: new Map(), byCode: new Map(), meta: {} };
const view = () => document.getElementById('view');

/* ---------- data loading ---------- */

async function loadJson(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

function buildStateResolver(states) {
  const names = [];
  for (const s of states) {
    names.push([s.name.toLowerCase(), s.code]);
    for (const a of s.aliases || []) names.push([a.toLowerCase(), s.code]);
  }
  names.sort((a, b) => b[0].length - a[0].length);
  return (text) => {
    if (!text) return '';
    const t = String(text).toLowerCase();
    for (const [n, code] of names) if (t.includes(n)) return code;
    return '';
  };
}

async function load() {
  const [pol, prec, ctx, st] = await Promise.all([
    loadJson('data/policies.json'),
    loadJson('data/precedents.json'),
    loadJson('data/context.json'),
    loadJson('data/states.json'),
  ]);
  D.meta = pol.meta || {};
  D.states = st.states;
  for (const s of D.states) D.byCode.set(s.code, s);
  const resolve = buildStateResolver(D.states);
  D.resolve = resolve;
  D.policies = (pol.policies || []).map((p) => {
    const q = { results: [], sources: [], why_it_worked: [], replicated_in: [], caveats: [], ...p };
    q.state_code = q.state_code || resolve(q.state);
    q.adopters = uniq((q.replicated_in || []).map((r) => r.code || resolve(r.state)).filter((c) => c && c !== q.state_code));
    q.ev_rank = EV[q.evidence_level]?.rank ?? 9;
    q.reach = q.impact?.reach ?? q.scaling?.target_population ?? null;
    q.cost_cr = q.impact?.annual_cost_cr ?? null;
    return q;
  });
  for (const p of D.policies) D.byId.set(p.id, p);
  D.precedents = (prec.precedents || []).filter((d) => Number.isFinite(d.state_year) && Number.isFinite(d.national_year));
  D.context = ctx || {};
}

const live = () => D.policies.filter((p) => !p.lesson);
const lessons = () => D.policies.filter((p) => p.lesson);
const stateName = (code) => D.byCode.get(code)?.name || code;
const sectorsPresent = () => SECTOR_ORDER.filter((s) => D.policies.some((p) => p.sector === s));

/* ---------- small renderers ---------- */

const evBadge = (lvl) => {
  const e = EV[lvl];
  if (!e) return '';
  return `<span class="ev" data-ev="${esc(lvl)}" data-tip="${esc(e.long)}"><i>${lvl === 'Mixed' ? '±' : esc(lvl)}</i>${esc(e.label)}</span>`;
};
const natChip = (p) => (p.national_status ? `<span class="chip ${p.national_status === 'none' ? 'warm' : ''}" data-tip="${esc(NAT_LONG[p.national_status] || '')}">${esc(NAT[p.national_status] || p.national_status)}</span>` : '');
const sectorChip = (p) => `<span class="chip sector">${esc(p.sector)}</span>`;

function headlineResult(p) {
  const i = Number.isInteger(p.headline) ? p.headline : 0;
  return p.results?.[i] || p.results?.[0];
}

function card(p) {
  const r = headlineResult(p);
  return `
    <article class="card ${p.lesson ? 'lesson' : ''}">
      <div class="meta">${sectorChip(p)}${evBadge(p.evidence_level)}${p.lesson ? '<span class="chip bad">Lesson: handle with care</span>' : natChip(p)}</div>
      <h3><a href="#/policy/${esc(p.id)}">${esc(p.name)}</a></h3>
      <div class="origin">${esc(p.state)} · since ${esc(p.year)}${p.adopters.length ? ` · copied by ${p.adopters.length} more` : ''}</div>
      <p class="short">${esc(p.short)}</p>
      ${r ? `<div class="headline"><b>${esc(r.value)}</b><span>${esc(r.metric)}</span></div>` : ''}
    </article>`;
}

function srcRef(p, sid) {
  if (!sid) return '';
  const ids = String(sid).split(/[,\s]+/).filter(Boolean);
  return ids.map((id) => {
    const idx = p.sources.findIndex((s) => s.id === id);
    if (idx < 0) return '';
    return `<sup class="src"><a href="#/policy/${esc(p.id)}" data-jump="src-${esc(id)}" aria-label="Source ${idx + 1}">[${idx + 1}]</a></sup>`;
  }).join('');
}

function sourceList(p) {
  return `<ol class="sources">${p.sources.map((s) => {
    const url = safeUrl(s.url);
    const title = url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(s.title || url)}</a>` : esc(s.title);
    return `<li id="src-${esc(s.id)}">${title}${s.publisher ? `, ${esc(s.publisher)}` : ''}${s.year ? ` (${esc(s.year)})` : ''}<span class="type">${esc(s.type || '')}</span></li>`;
  }).join('')}</ol>`;
}

function correctionLink(title) {
  if (!REPO_URL) return '#/contribute';
  return `${REPO_URL}/issues/new?template=data-correction.yml&title=${encodeURIComponent(title)}`;
}

/* ---------- views ---------- */

function viewHome() {
  const L = live();
  const origins = uniq(L.map((p) => p.state_code).filter(Boolean));
  const allUrls = new Set();
  for (const p of D.policies) for (const s of p.sources) if (s.url) allUrls.add(s.url);
  for (const d of D.precedents) for (const s of d.sources || []) if (s.url) allUrls.add(s.url);
  const lag = median(D.precedents.map((d) => d.national_year - d.state_year));
  const strong = L.filter((p) => p.evidence_level === 'A' || p.evidence_level === 'B')
    .sort((a, b) => a.ev_rank - b.ev_rank || (b.reach || 0) - (a.reach || 0));
  const featured = strong.slice(0, 6);
  const none = L.filter((p) => p.national_status === 'none').length;
  const gaps = D.context.gaps || [];
  const lessonList = lessons();
  const precTeaser = [...D.precedents].sort((a, b) => a.state_year - b.state_year).slice(0, 6);

  return `
    <section class="hero">
      <div class="wrap">
        <div class="eyebrow">Open source · Evidence first · Updated ${esc(D.meta.updated || '')}</div>
        <h1>India’s states have already solved many of India’s problems. One state at a time.</h1>
        <p class="lede">A catalogue of policies that worked in one state, with the data that shows it, what it would mean
        if every state did it, and a step-by-step playbook to make it happen. Every number links to its source.
        Nothing here is a promise: where the evidence is weak or contested, we say so.</p>
        <div class="hero-actions">
          <a class="btn primary" href="#/playbook">Explore the playbook</a>
          <a class="btn" href="#/impact">Build a national package</a>
          <a class="btn" href="#/states">See your state</a>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="tiles">
          <div class="tile"><div class="label">Policies documented</div><div class="value">${L.length}</div><p class="detail">${none} have no national equivalent at all</p></div>
          <div class="tile"><div class="label">States and UTs they come from</div><div class="value">${origins.length}</div><p class="detail">Good ideas come from every region</p></div>
          <div class="tile"><div class="label">Sources cited</div><div class="value">${allUrls.size}</div><p class="detail">Studies, government data, evaluations, reporting</p></div>
          <div class="tile"><div class="label">Typical wait, state idea → national scheme</div><div class="value">${Number.isFinite(lag) ? `${lag} years` : '–'}</div><p class="detail">Median across ${D.precedents.length} past cases. <a href="#/precedents">See them</a></p></div>
        </div>
      </div>
    </section>

    ${gaps.length ? `
    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <div><div class="eyebrow">Why this matters</div><h2>The gap between India’s best and worst states</h2></div>
          <p>The same country, the same Constitution, very different results. Each row shows the best state, the
          national average and the lowest state on one outcome.</p>
        </div>
        <div class="chart">${gapChart(gaps)}
          <p class="caveat">States differ in income, history and geography, so not all of the gap is policy. But much of it is, and the policies behind the best results are documented in this playbook.</p>
        </div>
        ${(D.context.gap_math || []).length ? `<div class="tiles" style="margin-top:14px">${D.context.gap_math.map((g) => `
          <div class="tile"><div class="label">${esc(g.label)}</div><div class="value">${esc(g.value)}</div><p class="detail">${esc(g.detail)} ${g.source?.url ? `<a href="${esc(safeUrl(g.source.url))}" target="_blank" rel="noopener">Source</a>` : ''}</p></div>`).join('')}</div>` : ''}
      </div>
    </section>` : ''}

    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <div><div class="eyebrow">Strongest evidence</div><h2>Proven in one state. Not yet in all.</h2></div>
          <p>Policies backed by causal studies or proper evaluations, sorted by how many people a national version would reach.</p>
        </div>
        <div class="grid">${featured.map(card).join('')}</div>
        <p style="margin-top:16px"><a class="btn" href="#/playbook">See all ${L.length} policies</a></p>
      </div>
    </section>

    ${precTeaser.length ? `
    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <div><div class="eyebrow">It has happened before</div><h2>Many national schemes started in one state</h2></div>
          <p>The rural job guarantee began in Maharashtra, school meals in Tamil Nadu, the right to information in states
          like Tamil Nadu, Goa and Rajasthan. The question is not whether states can lead, but how long the rest of India waits.</p>
        </div>
        <div class="chart">${dumbbellChart(precTeaser)}</div>
        <p style="margin-top:16px"><a class="btn" href="#/precedents">All ${D.precedents.length} precedents</a></p>
      </div>
    </section>` : ''}

    ${lessonList.length ? `
    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <div><div class="eyebrow">Lessons</div><h2>What did not work, or came with a cost</h2></div>
          <p>A playbook that only lists wins is a brochure. These well-known policies show what to avoid or fix before copying.</p>
        </div>
        <div class="grid">${lessonList.map(card).join('')}</div>
      </div>
    </section>` : ''}

    <section class="section">
      <div class="wrap">
        <div class="section-head"><div><div class="eyebrow">Who this is for</div><h2>Use it, check it, improve it</h2></div></div>
        <div class="grid">
          <div class="box"><h3>Officials and legislators</h3><p>Each policy has a step-by-step playbook, the lead department, KPIs with data sources, risks, and a printable brief. The impact builder costs a package for your state or the country.</p></div>
          <div class="box"><h3>Journalists and researchers</h3><p>Every figure links to a study, a government dataset or a report, with an evidence grade. All data downloads as JSON or CSV under CC BY 4.0.</p></div>
          <div class="box"><h3>Citizens</h3><p>See which proven policies your state already runs and which it does not, then ask your representatives why. Found an error or a missing policy? <a href="#/contribute">Tell us</a>.</p></div>
        </div>
      </div>
    </section>`;
}

/* Playbook explorer */

function filterPolicies(params) {
  const q = (params.get('q') || '').trim().toLowerCase();
  const sector = params.get('sector') || '';
  const state = params.get('state') || '';
  const ev = params.get('ev') || '';
  const nat = params.get('nat') || '';
  const cost = params.get('cost') || '';
  const showLessons = params.get('lessons') === '1';
  const sort = params.get('sort') || 'evidence';
  let list = D.policies.filter((p) => (showLessons ? true : !p.lesson));
  if (sector) list = list.filter((p) => p.sector === sector);
  if (state) list = list.filter((p) => p.state_code === state || (params.get('incl') === '1' && p.adopters.includes(state)));
  if (ev) list = list.filter((p) => p.evidence_level === ev);
  if (nat) list = list.filter((p) => p.national_status === nat);
  if (cost && COST_BANDS[cost]) list = list.filter((p) => COST_BANDS[cost].test(p.cost_cr));
  if (q) {
    list = list.filter((p) => [p.name, p.short, p.summary, p.state, p.sector, ...(p.results || []).map((r) => `${r.metric} ${r.detail}`)]
      .join(' ').toLowerCase().includes(q));
  }
  const by = {
    evidence: (a, b) => a.ev_rank - b.ev_rank || (b.reach || 0) - (a.reach || 0),
    reach: (a, b) => (b.reach || 0) - (a.reach || 0),
    newest: (a, b) => b.year - a.year,
    oldest: (a, b) => a.year - b.year,
    cost: (a, b) => (a.cost_cr ?? Infinity) - (b.cost_cr ?? Infinity),
    name: (a, b) => a.name.localeCompare(b.name),
  };
  list.sort(by[sort] || by.evidence);
  return list;
}

function viewPlaybook(params) {
  const sel = (name, opts, label) => `
    <div class="field"><label for="f-${name}">${label}</label>
      <select id="f-${name}" name="${name}">
        <option value="">All</option>
        ${opts.map(([v, t]) => `<option value="${esc(v)}" ${params.get(name) === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}
      </select></div>`;
  const originCodes = uniq(D.policies.map((p) => p.state_code).filter(Boolean)).sort((a, b) => stateName(a).localeCompare(stateName(b)));
  return `
    <div class="wrap">
      <div class="section" style="padding-bottom:12px">
        <div class="eyebrow">The playbook</div>
        <h1 style="font-size:clamp(1.8rem,3.5vw,2.5rem)">Policies that worked in one state</h1>
        <p class="lede">Filter by sector, origin, strength of evidence, national status or cost. Open any policy for the data, the national estimate and the implementation steps.</p>
      </div>
      <form class="filters" role="search" onsubmit="return false">
        <div class="field search"><label for="f-q">Search</label><input id="f-q" type="search" name="q" placeholder="e.g. girls, maternal, water, PDS" value="${esc(params.get('q') || '')}"></div>
        ${sel('sector', sectorsPresent().map((s) => [s, s]), 'Sector')}
        ${sel('state', originCodes.map((c) => [c, stateName(c)]), 'Origin state')}
        ${sel('ev', Object.entries(EV).map(([k, v]) => [k, `${k === 'Mixed' ? '±' : k}: ${v.label}`]), 'Evidence')}
        ${sel('nat', Object.entries(NAT), 'National status')}
        ${sel('cost', Object.entries(COST_BANDS).map(([k, v]) => [k, v.label]), 'National cost')}
        <div class="field"><label for="f-sort">Sort</label>
          <select id="f-sort" name="sort">
            ${[['evidence', 'Strongest evidence'], ['reach', 'Most people reached'], ['cost', 'Lowest cost'], ['newest', 'Newest'], ['oldest', 'Oldest'], ['name', 'A–Z']]
              .map(([v, t]) => `<option value="${v}" ${(params.get('sort') || 'evidence') === v ? 'selected' : ''}>${t}</option>`).join('')}
          </select></div>
        <label class="check"><input type="checkbox" name="lessons" ${params.get('lessons') === '1' ? 'checked' : ''}> Include lessons (what didn’t work)</label>
      </form>
      <div class="result-bar"><span id="count" aria-live="polite"></span>
        <span><button class="btn small" type="button" data-action="reset">Clear filters</button>
        <button class="btn small" type="button" data-action="csv-filtered">Download these as CSV</button></span></div>
      <div id="results" class="grid"></div>
      <div style="height:56px"></div>
    </div>`;
}

function bindPlaybook() {
  const form = view().querySelector('.filters');
  const render = () => {
    const params = new URLSearchParams();
    for (const el of form.elements) {
      if (!el.name) continue;
      if (el.type === 'checkbox') { if (el.checked) params.set(el.name, '1'); } else if (el.value) params.set(el.name, el.value);
    }
    if (params.get('sort') === 'evidence') params.delete('sort');
    setQuery('playbook', params);
    const list = filterPolicies(params);
    view().querySelector('#results').innerHTML = list.length ? list.map(card).join('') : '<div class="empty">No policies match these filters. <button class="btn small" type="button" data-action="reset">Clear filters</button></div>';
    view().querySelector('#count').textContent = `${list.length} ${list.length === 1 ? 'policy' : 'policies'}`;
    return list;
  };
  let t;
  form.addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(render, e.target.type === 'search' ? 150 : 0); });
  view().addEventListener('click', (e) => {
    const a = e.target.closest('[data-action]');
    if (!a) return;
    if (a.dataset.action === 'reset') {
      form.reset();
      for (const el of form.elements) { if (el.type === 'search') el.value = ''; if (el.tagName === 'SELECT') el.value = el.name === 'sort' ? 'evidence' : ''; if (el.type === 'checkbox') el.checked = false; }
      render();
    }
    if (a.dataset.action === 'csv-filtered') download('india-states-playbook-filtered.csv', policiesCsv(render()), 'text/csv');
  });
  render();
}

/* Policy page */

function viewPolicy(id) {
  const p = D.byId.get(id);
  if (!p) return viewNotFound();
  document.title = `${p.name} (${p.state}) · India States Playbook`;
  const imp = p.impact || {};
  const sc = p.scaling || {};
  const pb = p.playbook || {};
  const repl = DEFAULT_REPLICATION;
  const adopters = p.replicated_in || [];
  const mini = cartogram(D.states, (code) => {
    if (code === p.state_code) return { n: 0, fill: 'var(--bin4)', ink: 'var(--bin4-ink)', tip: `${stateName(code)}: origin` };
    if (p.adopters.includes(code)) return { n: 0, fill: 'var(--bin2)', ink: 'var(--bin2-ink)', tip: `${stateName(code)}: has a version` };
    return { n: 0, fill: 'var(--surface-2)', ink: 'var(--ink-3)', tip: `${stateName(code)}: none recorded` };
  }, { interactive: false, size: 40, gap: 3 });

  return `
    <div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="#/playbook">Playbook</a> / <a href="#/playbook?sector=${encodeURIComponent(p.sector)}">${esc(p.sector)}</a></nav>
      <header class="policy-head">
        ${p.lesson ? '<div class="notice"><p><strong>Lesson entry.</strong> This policy is here because of what went wrong or what it cost, not as a model to copy as-is.</p></div>' : ''}
        <h1>${esc(p.name)}</h1>
        <p class="lede">${esc(p.short)}</p>
        <div class="meta">
          <span class="chip">${esc(p.state)} · ${esc(p.year)}</span>
          ${sectorChip(p)} ${evBadge(p.evidence_level)} ${p.lesson ? '' : natChip(p)}
          ${p.status_2026 ? `<span class="chip">Now: ${esc(p.status_2026)}</span>` : ''}
        </div>
      </header>

      <div class="policy-layout">
        <div>
          <section><h2>What it is</h2><p>${esc(p.summary)}</p></section>

          <section>
            <h2>The evidence</h2>
            <div class="results">
              ${p.results.map((r) => `
                <div class="result">
                  <div class="value">${esc(r.value)}</div>
                  <div class="metric">${esc(r.metric)}${srcRef(p, r.source)}</div>
                  <p>${esc(r.detail)}</p>
                  ${r.verified === false ? '<div class="unverified" data-tip="We could not confirm this number on the source page itself. Treat it as a lead and check the source.">Not independently verified</div>' : ''}
                </div>`).join('')}
            </div>
            <p><strong>Evidence grade: ${esc(p.evidence_level)} (${esc(EV[p.evidence_level]?.label || '')}).</strong> ${esc(p.evidence_note || '')}</p>
          </section>

          ${p.why_it_worked.length ? `<section><h2>${p.lesson ? 'What went wrong, and why' : 'Why it worked'}</h2><ul class="ticks">${p.why_it_worked.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></section>` : ''}

          <section>
            <h2>Who has copied it</h2>
            ${adopters.length ? `<ul class="ticks">${adopters.map((r) => `<li><strong>${esc(r.state)}</strong>${r.scheme ? `: ${esc(r.scheme)}` : ''}${r.year ? ` (${esc(r.year)})` : ''}${srcRef(p, r.source)}</li>`).join('')}</ul>` : '<p>No other state is recorded as running a version of this. If yours does, <a href="#/contribute">tell us</a>.</p>'}
            <div style="max-width:420px;margin-top:12px">${mini}
              <div class="legend"><span><i class="sw" style="background:var(--bin4)"></i>Origin</span><span><i class="sw" style="background:var(--bin2)"></i>Has a version</span><span><i class="sw" style="background:var(--surface-2);border:1px solid var(--line-2)"></i>None recorded</span></div>
            </div>
          </section>

          ${p.lesson ? '' : `
          <section>
            <h2>What India has today</h2>
            <p><strong>${esc(NAT[p.national_status] || '')}.</strong> ${esc(p.national_note || '')}</p>
          </section>

          <section>
            <h2>If every state did this</h2>
            ${sc.target_group ? `<dl class="kv">
              <dt>Who benefits</dt><dd>${esc(sc.target_group)}</dd>
              ${sc.target_population ? `<dt>How many</dt><dd>${fmtCount(sc.target_population)} ${esc(sc.target_unit || '')}${srcRef(p, sc.target_source)}</dd>` : ''}
              ${sc.unit_cost_inr ? `<dt>Cost per unit</dt><dd>${fmtRupees(sc.unit_cost_inr)} <span class="muted">(${esc(sc.unit_cost_basis || '')})</span></dd>` : ''}
              ${sc.effect ? `<dt>Effect applied</dt><dd>${esc(sc.effect)}</dd>` : ''}
            </dl>` : ''}
            ${sc.national_estimate ? `<p style="margin-top:12px">${esc(sc.national_estimate)}</p>` : ''}
            ${imp.outcome_value != null || imp.annual_cost_cr != null ? `
            <div class="tiles" style="margin:14px 0">
              ${imp.reach ? `<div class="tile"><div class="label">People reached</div><div class="value">${fmtCount(imp.reach)}</div><p class="detail">${esc(imp.reach_unit || '')}</p></div>` : ''}
              ${imp.annual_cost_cr != null ? `<div class="tile"><div class="label">${imp.annual_cost_cr < 0 ? 'Net saving per year' : 'Gross cost per year'}</div><div class="value">${fmtCrore(Math.abs(imp.annual_cost_cr))}</div><p class="detail">${esc(imp.cost_note || '')}</p></div>` : ''}
              ${imp.outcome_value != null ? `<div class="tile"><div class="label">Expected result at ${repl}% of the origin effect</div><div class="value">${fmtCount(imp.outcome_value * repl / 100)}</div><p class="detail">${esc(imp.outcome_unit || '')}</p></div>` : ''}
            </div>
            ${imp.outcome_note ? `<div class="math">${esc(imp.outcome_note)}</div>` : ''}
            <p class="small muted" style="margin-top:8px">Estimates are indicative. They assume a national version achieves ${repl}% of the effect measured in ${esc(p.state)}, because effects usually shrink at scale. Change this assumption in the <a href="#/impact?p=${esc(p.id)}">impact builder</a>. See the <a href="#/method">method</a>.</p>` : ''}
          </section>

          <section>
            <h2>How to implement it</h2>
            <dl class="kv" style="margin-bottom:16px">
              ${pb.owner ? `<dt>Lead</dt><dd>${esc(pb.owner)}</dd>` : ''}
              ${pb.vehicle ? `<dt>Vehicle</dt><dd>${esc(pb.vehicle)}</dd>` : ''}
              ${pb.time_to_impact ? `<dt>Time to impact</dt><dd>${esc(pb.time_to_impact)}</dd>` : ''}
            </dl>
            ${(pb.steps || []).length ? `<h3>Steps</h3><ol class="steps">${pb.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
            ${(pb.kpis || []).length ? `<h3>Track these numbers</h3><ul class="ticks">${pb.kpis.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
            ${(pb.risks || []).length ? `<h3 style="margin-top:16px">Risks and how to handle them</h3><ul class="ticks">${pb.risks.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
          </section>`}

          ${p.caveats.length ? `<section><h2>Caveats</h2><ul class="ticks">${p.caveats.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></section>` : ''}

          <section><h2>Sources</h2>${sourceList(p)}</section>
        </div>

        <aside class="aside">
          <div class="box">
            <h3>At a glance</h3>
            <dl class="kv">
              <dt>Origin</dt><dd>${esc(p.state)}</dd>
              <dt>Since</dt><dd>${esc(p.year)}</dd>
              <dt>Sector</dt><dd>${esc(p.sector)}</dd>
              <dt>Evidence</dt><dd>${esc(p.evidence_level)}: ${esc(EV[p.evidence_level]?.label || '')}</dd>
              ${p.lesson ? '' : `<dt>Nationally</dt><dd>${esc(NAT[p.national_status] || '')}</dd>`}
              <dt>Copied by</dt><dd>${p.adopters.length} state${p.adopters.length === 1 ? '' : 's'} recorded</dd>
              ${imp.annual_cost_cr != null ? `<dt>National cost</dt><dd>${imp.annual_cost_cr < 0 ? 'saves ' : ''}${fmtCrore(Math.abs(imp.annual_cost_cr))}/yr</dd>` : ''}
            </dl>
          </div>
          ${p.lesson ? '' : `<button class="btn primary" type="button" data-action="add-pack" data-id="${esc(p.id)}">Add to impact builder</button>`}
          <button class="btn" type="button" data-action="print">Print this brief</button>
          <button class="btn" type="button" data-action="copy-link">Copy link</button>
          <a class="btn" href="${esc(correctionLink(`Correction: ${p.name}`))}" ${REPO_URL ? 'target="_blank" rel="noopener"' : ''}>Suggest a correction</a>
        </aside>
      </div>
    </div>`;
}

function bindPolicy() {
  view().addEventListener('click', async (e) => {
    const j = e.target.closest('[data-jump]');
    if (j) {
      e.preventDefault();
      const el = document.getElementById(j.dataset.jump);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.style.background = 'var(--warm-wash)';
        setTimeout(() => { el.style.background = ''; }, 1600);
      }
      return;
    }
    const a = e.target.closest('[data-action]');
    if (!a) return;
    if (a.dataset.action === 'print') window.print();
    if (a.dataset.action === 'copy-link') {
      const ok = await copyText(location.href);
      a.textContent = ok ? 'Link copied' : 'Copy failed';
      setTimeout(() => { a.textContent = 'Copy link'; }, 1600);
    }
    if (a.dataset.action === 'add-pack') {
      const pack = new Set(readPack());
      pack.add(a.dataset.id);
      savePack([...pack]);
      location.hash = `#/impact?p=${[...pack].join(',')}`;
    }
  });
}

/* Impact builder */

function readPack() {
  try { return JSON.parse(localStorage.getItem('isp-pack') || 'null') || null; } catch { return null; }
}
function savePack(ids) {
  try { localStorage.setItem('isp-pack', JSON.stringify(ids)); } catch { /* private mode */ }
}

const PRESETS = {
  strong: { label: 'Strongest evidence (A and B)', pick: (p) => p.evidence_level === 'A' || p.evidence_level === 'B' },
  women: { label: 'Women and girls', pick: (p) => p.sector === 'Women & Safety' || /girl|women|woman|maternal|mother/i.test(`${p.name} ${p.short}`) },
  health: { label: 'Health', pick: (p) => p.sector === 'Health' },
  cheap: { label: 'Under ₹1,000 crore a year', pick: (p) => p.cost_cr != null && p.cost_cr < 1000 },
  savers: { label: 'Saves money', pick: (p) => p.cost_cr != null && p.cost_cr < 0 },
};

function viewImpact(params) {
  const L = live();
  const fromUrl = (params.get('p') || '').split(',').filter((id) => D.byId.has(id));
  const saved = readPack();
  const initial = fromUrl.length ? fromUrl : (saved && saved.length ? saved.filter((id) => D.byId.has(id)) : L.filter(PRESETS.strong.pick).map((p) => p.id));
  const repl = Number(params.get('r')) || DEFAULT_REPLICATION;
  const bySector = SECTOR_ORDER.map((s) => [s, L.filter((p) => p.sector === s)]).filter(([, l]) => l.length);
  return `
    <div class="wrap">
      <div class="section" style="padding-bottom:16px">
        <div class="eyebrow">Impact builder</div>
        <h1 style="font-size:clamp(1.8rem,3.5vw,2.5rem)">What if every state did this?</h1>
        <p class="lede">Pick policies to build a national package. See what it would cost each year, how many people it would reach and the results to expect, under an assumption you control.</p>
      </div>
      <div class="impact-layout">
        <div>
          <div class="presets" role="group" aria-label="Presets">
            ${Object.entries(PRESETS).map(([k, v]) => `<button class="btn small" type="button" data-preset="${k}">${esc(v.label)}</button>`).join('')}
            <button class="btn small" type="button" data-preset="all">All</button>
            <button class="btn small" type="button" data-preset="none">Clear</button>
          </div>
          <div class="picker" id="picker">
            ${bySector.map(([s, list]) => `
              <h3>${esc(s)}</h3>
              ${list.map((p) => `
                <label class="pick">
                  <input type="checkbox" value="${esc(p.id)}" ${initial.includes(p.id) ? 'checked' : ''}>
                  <span><span class="name">${esc(p.name)}</span><br><span class="sub">${esc(p.state)} · ${esc(p.evidence_level)} · ${esc(p.short)}</span></span>
                  <span class="sub tnum">${p.cost_cr == null ? 'not costed' : (p.cost_cr < 0 ? `saves ${fmtCrore(-p.cost_cr)}` : fmtCrore(p.cost_cr))}</span>
                </label>`).join('')}`).join('')}
          </div>
        </div>
        <div class="summary">
          <div class="box">
            <label for="repl"><strong>How much of the origin state’s effect carries over nationally?</strong></label>
            <div class="slider-row"><input id="repl" type="range" min="10" max="100" step="5" value="${repl}"><output for="repl" id="repl-out">${repl}%</output></div>
            <p class="small muted" style="margin:6px 0 0">Effects usually shrink when a programme is scaled up by a different government. 50% is our cautious default. Costs are not discounted.</p>
          </div>
          <div id="impact-out"></div>
        </div>
      </div>
      <div style="height:56px"></div>
    </div>`;
}

function bindImpact() {
  const picker = view().querySelector('#picker');
  const slider = view().querySelector('#repl');
  const out = view().querySelector('#impact-out');
  const fiscal = D.context.fiscal || {};
  const render = () => {
    const ids = [...picker.querySelectorAll('input:checked')].map((i) => i.value);
    const repl = Number(slider.value);
    view().querySelector('#repl-out').textContent = `${repl}%`;
    savePack(ids);
    const params = new URLSearchParams();
    if (ids.length) params.set('p', ids.join(','));
    if (repl !== DEFAULT_REPLICATION) params.set('r', String(repl));
    setQuery('impact', params);
    const sel = ids.map((id) => D.byId.get(id)).filter(Boolean);
    const costed = sel.filter((p) => p.cost_cr != null);
    const gross = costed.filter((p) => p.cost_cr > 0).reduce((s, p) => s + p.cost_cr, 0);
    const saves = costed.filter((p) => p.cost_cr < 0).reduce((s, p) => s - p.cost_cr, 0);
    const net = gross - saves;
    const reach = sel.reduce((s, p) => s + (p.impact?.reach || 0), 0);
    const notCosted = sel.length - costed.length;
    const pctGdp = fiscal.gdp_cr ? (net / fiscal.gdp_cr) * 100 : null;
    const pctExp = fiscal.gg_exp_cr ? (net / fiscal.gg_exp_cr) * 100 : null;
    const bars = costed.filter((p) => p.cost_cr !== 0).sort((a, b) => Math.abs(b.cost_cr) - Math.abs(a.cost_cr))
      .map((p) => ({ label: p.name, value: p.cost_cr }));
    out.innerHTML = !sel.length ? '<div class="empty">Pick at least one policy.</div>' : `
      <div class="tiles">
        <div class="tile"><div class="label">Policies in the package</div><div class="value">${sel.length}</div><p class="detail">${notCosted ? `${notCosted} not costed (no reliable unit cost)` : 'All costed'}</p></div>
        <div class="tile"><div class="label">Net cost per year</div><div class="value">${net < 0 ? 'saves ' : ''}${fmtCrore(Math.abs(net))}</div>
          <p class="detail">${fmtCrore(gross)} cost${saves ? `, ${fmtCrore(saves)} saved` : ''}${pctGdp != null ? ` · ${fmtPct(Math.abs(pctGdp), 2)} of GDP` : ''}${pctExp != null ? ` · ${fmtPct(Math.abs(pctExp), 2)} of all government spending` : ''}</p></div>
        <div class="tile"><div class="label">People and places reached</div><div class="value">${fmtCount(reach)}</div><p class="detail">Added across policies; one person can be counted in several</p></div>
      </div>
      <div class="chart" style="margin-top:14px">
        <h3>Results to expect at ${repl}% of the origin effect</h3>
        <p class="sub">Outcomes are in different units, so they are listed, not added up.</p>
        <div class="table-wrap" style="border:0">
          <table>
            <thead><tr><th>Policy</th><th>Expected result</th><th class="num">Cost / yr</th></tr></thead>
            <tbody>${sel.map((p) => {
              const i = p.impact || {};
              const res = i.outcome_value != null ? `<strong>${fmtCount(i.outcome_value * repl / 100)}</strong> ${esc(i.outcome_unit || '')}` : `<span class="muted">${esc(i.outcome_unit ? `Not quantified: ${i.outcome_unit}` : 'Not quantified')}</span>`;
              return `<tr><td><a href="#/policy/${esc(p.id)}">${esc(p.name)}</a><br><span class="small muted">${esc(p.state)} · evidence ${esc(p.evidence_level)}</span></td><td>${res}</td><td class="num">${p.cost_cr == null ? '–' : (p.cost_cr < 0 ? `saves ${fmtCrore(-p.cost_cr)}` : fmtCrore(p.cost_cr))}</td></tr>`;
            }).join('')}</tbody>
          </table>
        </div>
      </div>
      ${bars.length ? `<div class="chart" style="margin-top:14px"><h3>Annual cost by policy</h3><p class="sub">Gross national cost in ₹ crore, before subtracting what states already spend.</p>${costBars(bars)}</div>` : ''}
      <div class="box" style="margin-top:14px">
        <p class="small" style="margin:0 0 10px">Reference points: ${fiscal.gdp_cr ? `India’s GDP ${esc(fiscal.gdp_year || '')} is about ${fmtCrore(fiscal.gdp_cr)}` : ''}${fiscal.gg_exp_cr ? `; Union and state governments together spend about ${fmtCrore(fiscal.gg_exp_cr)} a year (${esc(fiscal.gg_exp_year || '')})` : ''}. ${fiscal.note ? esc(fiscal.note) : ''}</p>
        <button class="btn small" type="button" data-action="share">Copy link to this package</button>
        <button class="btn small" type="button" data-action="csv-pack">Download as CSV</button>
      </div>`;
    out.dataset.ids = ids.join(',');
    out.dataset.repl = String(repl);
  };
  picker.addEventListener('change', render);
  slider.addEventListener('input', render);
  view().addEventListener('click', async (e) => {
    const pr = e.target.closest('[data-preset]');
    if (pr) {
      const k = pr.dataset.preset;
      for (const box of picker.querySelectorAll('input')) {
        const p = D.byId.get(box.value);
        box.checked = k === 'all' ? true : k === 'none' ? false : PRESETS[k].pick(p);
      }
      render();
      return;
    }
    const a = e.target.closest('[data-action]');
    if (!a) return;
    if (a.dataset.action === 'share') {
      const ok = await copyText(location.href);
      a.textContent = ok ? 'Link copied' : 'Copy failed';
      setTimeout(() => { a.textContent = 'Copy link to this package'; }, 1600);
    }
    if (a.dataset.action === 'csv-pack') {
      const repl = Number(out.dataset.repl);
      const rows = [['id', 'policy', 'origin', 'evidence', 'reach', 'reach_unit', 'annual_cost_inr_crore', `expected_result_at_${repl}pct`, 'result_unit']];
      for (const id of out.dataset.ids.split(',').filter(Boolean)) {
        const p = D.byId.get(id);
        const i = p.impact || {};
        rows.push([p.id, p.name, p.state, p.evidence_level, i.reach ?? '', i.reach_unit ?? '', p.cost_cr ?? '', i.outcome_value != null ? Math.round(i.outcome_value * repl / 100) : '', i.outcome_unit ?? '']);
      }
      download('national-package.csv', toCsv(rows), 'text/csv');
    }
  });
  render();
}

/* States */

function stateRecord(code) {
  const L = live();
  const origin = L.filter((p) => p.state_code === code);
  const adopted = L.filter((p) => p.adopters.includes(code));
  const opps = L.filter((p) => p.state_code !== code && !p.adopters.includes(code))
    .sort((a, b) => a.ev_rank - b.ev_rank || (b.reach || 0) - (a.reach || 0));
  return { origin, adopted, opps };
}

function viewStates(code) {
  const sel = D.byCode.has(code) ? code : '';
  const L = live();
  const map = cartogram(D.states, (c) => {
    const r = stateRecord(c);
    const n = r.origin.length + r.adopted.length;
    const name = stateName(c);
    const tip = `${esc(name)}: ${r.origin.length} originated, ${r.adopted.length} adopted`;
    return { n, tip, aria: `${name}: ${r.origin.length} policies originated here, ${r.adopted.length} adopted. Show details.` };
  }, { selected: sel });
  const states = D.states.filter((s) => L.some((p) => p.state_code === s.code || p.adopters.includes(s.code)));
  const matrixRows = [...L].sort((a, b) => SECTOR_ORDER.indexOf(a.sector) - SECTOR_ORDER.indexOf(b.sector) || a.name.localeCompare(b.name));
  return `
    <div class="wrap">
      <div class="section" style="padding-bottom:16px">
        <div class="eyebrow">States</div>
        <h1 style="font-size:clamp(1.8rem,3.5vw,2.5rem)">What each state has done, and what it could copy</h1>
        <p class="lede">Darker tiles have more of this playbook’s policies on record, as the state that started them or one that copied them. Select a state to see its list and its biggest opportunities.</p>
      </div>
      <div class="states-layout">
        <div class="chart">
          ${map}
          <div class="legend">${SEQ_LEGEND.map((l) => `<span><i class="sw" style="background:${seqColor(l.n).fill};${l.n === 0 ? 'border:1px solid var(--line-2)' : ''}"></i>${l.label}</span>`).join('')}<span class="muted">policies on record</span></div>
          <p class="caveat">A tile map: each state or UT is one equal square placed roughly where it lies, so small states are as visible as large ones. It is not a boundary map.</p>
        </div>
        <div id="state-panel">${sel ? statePanel(sel) : '<div class="box"><p style="margin:0">Select a state on the map (or tab to it and press Enter).</p></div>'}</div>
      </div>
      <section class="section">
        <details>
          <summary><strong>Full adoption matrix</strong> <span class="muted">(${matrixRows.length} policies × ${states.length} states with a record)</span></summary>
          <div class="table-wrap" style="margin-top:12px">
            <table class="matrix">
              <thead><tr><th>Policy</th>${states.map((s) => `<th class="rot" title="${esc(s.name)}"><div>${esc(s.code)}</div></th>`).join('')}</tr></thead>
              <tbody>${matrixRows.map((p) => `<tr><td><a href="#/policy/${esc(p.id)}">${esc(p.name)}</a></td>${states.map((s) => {
                if (p.state_code === s.code) return `<td><span class="mk origin" role="img" aria-label="${esc(s.name)}: origin" title="${esc(s.name)}: origin"></span></td>`;
                if (p.adopters.includes(s.code)) return `<td><span class="mk adopt" role="img" aria-label="${esc(s.name)}: has a version" title="${esc(s.name)}: has a version"></span></td>`;
                return '<td></td>';
              }).join('')}</tr>`).join('')}</tbody>
            </table>
          </div>
          <div class="legend"><span><i class="mk origin"></i> Origin</span><span><i class="mk adopt"></i> Has a version</span><span class="muted">Blank means none recorded in our sources, not proof that a state does nothing.</span></div>
        </details>
      </section>
    </div>`;
}

function statePanel(code) {
  const r = stateRecord(code);
  const name = stateName(code);
  const li = (p) => `<li><a href="#/policy/${esc(p.id)}">${esc(p.name)}</a> <span class="muted small">· ${esc(p.state)} · ${esc(p.evidence_level)}</span></li>`;
  const top = r.opps.filter((p) => p.evidence_level !== 'Mixed').slice(0, 10);
  return `
    <div class="box">
      <h2 style="font-size:1.5rem">${esc(name)}</h2>
      <div class="tiles three" style="margin-bottom:14px">
        <div class="tile"><div class="label">Started here</div><div class="value">${r.origin.length}</div></div>
        <div class="tile"><div class="label">Copied here</div><div class="value">${r.adopted.length}</div></div>
        <div class="tile"><div class="label">Proven elsewhere, none recorded here</div><div class="value">${r.opps.length}</div></div>
      </div>
      ${r.origin.length ? `<h3>Started in ${esc(name)}</h3><ul class="ticks">${r.origin.map(li).join('')}</ul>` : ''}
      ${r.adopted.length ? `<h3 style="margin-top:14px">Versions running in ${esc(name)}</h3><ul class="ticks">${r.adopted.map(li).join('')}</ul>` : ''}
      ${top.length ? `<h3 style="margin-top:14px">Biggest opportunities for ${esc(name)}</h3><p class="small muted">Strongest evidence first. “None recorded” means our sources do not show a version here; the state may run something similar. <a href="#/contribute">Correct us</a>.</p><ul class="ticks">${top.map(li).join('')}</ul>
      <p><a class="btn small" href="#/impact?p=${top.map((p) => p.id).join(',')}">Cost this package for India</a></p>` : ''}
    </div>`;
}

function bindStates() {
  const svg = view().querySelector('.cartogram');
  const pick = (code) => {
    if (!code) return;
    view().querySelector('#state-panel').innerHTML = statePanel(code);
    for (const g of svg.querySelectorAll('.tile-g')) g.classList.toggle('selected', g.dataset.code === code);
    history.replaceState(null, '', `#/states/${code}`);
    document.title = `${stateName(code)} · States · India States Playbook`;
    if (window.innerWidth < 960) view().querySelector('#state-panel').scrollIntoView({ behavior: 'smooth' });
  };
  svg.addEventListener('click', (e) => pick(e.target.closest('.tile-g')?.dataset.code));
  svg.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e.target.closest('.tile-g')?.dataset.code); }
  });
}

/* Precedents */

function viewPrecedents(params) {
  const P = [...D.precedents].sort((a, b) => a.state_year - b.state_year);
  const lags = P.map((d) => d.national_year - d.state_year);
  const fastest = P.reduce((m, d) => (d.national_year - d.state_year < m.national_year - m.state_year ? d : m), P[0]);
  const slowest = P.reduce((m, d) => (d.national_year - d.state_year > m.national_year - m.state_year ? d : m), P[0]);
  setTimeout(() => {
    const f = params.get('focus');
    if (f) document.getElementById(`prec-${f}`)?.scrollIntoView({ block: 'center' });
  }, 0);
  return `
    <div class="wrap">
      <div class="section" style="padding-bottom:16px">
        <div class="eyebrow">Precedents</div>
        <h1 style="font-size:clamp(1.8rem,3.5vw,2.5rem)">States as India’s laboratories</h1>
        <p class="lede">Some of India’s largest national programmes began as one state’s experiment. Each line runs from the year a state started to the year a national version arrived.</p>
      </div>
      ${P.length ? `
      <div class="tiles" style="margin-bottom:16px">
        <div class="tile"><div class="label">Precedents documented</div><div class="value">${P.length}</div></div>
        <div class="tile"><div class="label">Median wait</div><div class="value">${median(lags)} years</div></div>
        <div class="tile"><div class="label">Fastest</div><div class="value">${fastest.national_year - fastest.state_year} yrs</div><p class="detail">${esc(fastest.state_scheme)} → ${esc(fastest.national_scheme)}</p></div>
        <div class="tile"><div class="label">Slowest</div><div class="value">${slowest.national_year - slowest.state_year} yrs</div><p class="detail">${esc(slowest.state_scheme)} → ${esc(slowest.national_scheme)}</p></div>
      </div>
      <div class="chart">${dumbbellChart(P)}</div>
      <section class="section"><div class="prec-list">${P.map((d) => `
        <article class="prec" id="prec-${esc(d.id)}">
          <div class="muted small">${esc(d.state)}</div>
          <div class="arrow"><span>${esc(d.state_scheme)} <span class="yr">${esc(d.state_year)}</span></span><span aria-hidden="true">→</span><span>${esc(d.national_scheme)} <span class="yr">${esc(d.national_year)}</span></span></div>
          <div class="lag">${d.national_year - d.state_year} years later</div>
          <p>${esc(d.story)}</p>
          ${d.national_scale ? `<p><strong>Today:</strong> ${esc(d.national_scale)}</p>` : ''}
          <div class="small">${(d.sources || []).map((s, i) => safeUrl(s.url) ? `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(s.publisher || `Source ${i + 1}`)}</a>` : '').filter(Boolean).join(' · ')}</div>
        </article>`).join('')}</div></section>` : '<p>No precedents loaded.</p>'}
    </div>`;
}

/* Method and Contribute (prose) */

function viewMethod() {
  const m = D.meta;
  return `
    <div class="wrap prose">
      <div class="eyebrow">Method</div>
      <h1 style="font-size:clamp(1.8rem,3.5vw,2.5rem)">How this playbook is built</h1>
      <p class="lede">The rules we follow, so you can judge every number yourself.</p>

      <h2>What gets in</h2>
      <ul>
        <li>A policy designed and run by one state (or a city within it) with measurable results.</li>
        <li>India as a whole has not adopted it, or has adopted only a part or a weaker version.</li>
        <li>At least one source we can link to for each result. Official data and peer-reviewed studies come first; news reports are used for administrative figures quoted from officials and are labelled as such.</li>
        <li>We also list well-known policies that failed or had serious side effects, marked <em>Lesson</em>, because knowing what not to copy matters as much.</li>
      </ul>

      <h2>Evidence grades</h2>
      <div class="table-wrap"><table class="ev-table">
        <thead><tr><th>Grade</th><th>Means</th></tr></thead>
        <tbody>${Object.entries(EV).map(([k, v]) => `<tr><td>${evBadge(k)}</td><td>${esc(v.long)}</td></tr>`).join('')}</tbody>
      </table></div>
      <p>A grade describes the strength of the evidence, not the importance of the idea. A “Reported” policy can still be worth copying, but it should be copied with an evaluation built in.</p>
      <p>Each result also carries a verification flag. Results marked <em>Not independently verified</em> could not be confirmed on the linked page itself (for example a paywalled paper quoted by a reliable outlet). Treat them as leads.</p>

      <h2>National impact estimates</h2>
      <p>For each policy we estimate, from public data: who would benefit nationally and how many (the <em>reach</em>), the gross annual cost
      (reach × cost per person, at the origin state’s cost, adjusted to recent prices where stated), and an expected result (reach × the
      baseline rate × the effect measured in the origin state). The arithmetic is printed on each policy page.</p>
      <p>We then apply a <strong>replication factor</strong>, 50% by default, which you can change in the impact builder. Programmes rarely
      deliver the same effect when scaled by a different government in a different place: implementation quality varies, the first
      adopters are often the best-suited places, and pilots get extra attention. Studies of scaling in India and elsewhere find large
      “voltage drops”. Halving the effect is a simple, transparent hedge, not a precise estimate.</p>
      <p>What the estimates leave out: costs already being met by states that run a version (the figures are gross, not incremental),
      administrative set-up costs, and general-equilibrium effects. Outcomes in different units are never added together. People reached are
      summed across policies, so one person can be counted more than once.</p>

      <h2>States and the tile map</h2>
      <p>“Copied by” lists states that our sources show running a version of the policy. A blank does not prove that a state does nothing;
      it means we have no source for it yet. The map is an equal-tile grid, not a boundary map.</p>

      <h2>How the research was done</h2>
      <p>The first edition (${esc(m.updated || '')}) was compiled with AI-assisted research across government reports, datasets,
      peer-reviewed studies, independent evaluations and reporting, then edited by hand. Every number carries a source link and a
      verification flag. This is a starting point for public scrutiny, not the last word: please check the sources and send corrections.</p>

      <h2>Limits</h2>
      <ul>
        <li>Most state policies are never rigorously evaluated. That says more about evaluation in India than about the policies.</li>
        <li>Before-after comparisons can mistake national trends for a state’s success; we say when a comparison group is missing.</li>
        <li>Costs and populations change every year; each figure states its year.</li>
        <li>Political sensitivity: we include schemes from governments of every party and judge them only on evidence.</li>
      </ul>

      <h2>How to cite</h2>
      <pre><code>India States Playbook (${esc((m.updated || '').slice(0, 4))}). Open-source catalogue of replicable state policies, version ${esc(m.version || '')}. Data under CC BY 4.0.</code></pre>
    </div>`;
}

function viewContribute() {
  const repo = REPO_URL ? `<a href="${esc(REPO_URL)}" target="_blank" rel="noopener">${esc(REPO_URL.replace(/^https:\/\//, ''))}</a>` : 'the project’s GitHub repository';
  return `
    <div class="wrap prose">
      <div class="eyebrow">Open source</div>
      <h1 style="font-size:clamp(1.8rem,3.5vw,2.5rem)">Help build India’s playbook</h1>
      <p class="lede">This is a public good. The code is MIT-licensed and the data is CC BY 4.0: use it, copy it, build on it.</p>

      <h2>Report an error</h2>
      <p>Open an issue on ${repo} using the “Data correction” template. Include the policy, the figure, what it should be and a link to the source. Corrections with a primary source are merged first.</p>

      <h2>Add a policy</h2>
      <ol>
        <li>Check it fits: started by one state, measurable results, not (fully) national.</li>
        <li>Add an entry to <code>data/policies.json</code> following <code>data/schema/policy.schema.json</code>. Copy an existing entry as a template.</li>
        <li>Every result needs a source id that exists in the entry’s <code>sources</code> list, and every source needs a working URL.</li>
        <li>Run <code>node scripts/validate.mjs</code>. It checks ids, references, grades and numbers.</li>
        <li>Open a pull request. A maintainer checks the sources before merging.</li>
      </ol>

      <h2>Run it locally</h2>
      <pre><code>git clone &lt;repo-url&gt;
cd india-states-playbook
node scripts/serve.mjs        # http://localhost:8080
node scripts/validate.mjs     # check the data</code></pre>
      <p>No build step and no dependencies: plain HTML, CSS and JavaScript modules. It deploys to Vercel, Netlify or GitHub Pages as static files.</p>

      <h2>Most wanted</h2>
      <ul>
        <li>Translations into Hindi and other Indian languages.</li>
        <li>District-level adoption data and state budget figures for each policy.</li>
        <li>New evaluations as they are published, and policies from states with few entries so far (especially the North-East).</li>
        <li>Officials’ notes from implementing a policy: what the paperwork does not say.</li>
      </ul>

      <h2>Ground rules</h2>
      <p>Evidence over opinion, every party judged by the same standard, no personal attacks. See <code>CODE_OF_CONDUCT.md</code>.</p>
    </div>`;
}

function viewNotFound() {
  return `<div class="wrap prose"><h1>Not found</h1><p>That page does not exist. <a href="#/playbook">Go to the playbook</a>.</p></div>`;
}

/* ---------- CSV ---------- */

function policiesCsv(list = D.policies) {
  const rows = [['id', 'name', 'origin_state', 'year', 'sector', 'lesson', 'evidence_level', 'national_status', 'headline_metric', 'headline_value',
    'reach', 'reach_unit', 'annual_cost_inr_crore', 'expected_outcome_full_effect', 'outcome_unit', 'copied_by', 'source_urls']];
  for (const p of list) {
    const r = headlineResult(p) || {};
    const i = p.impact || {};
    rows.push([p.id, p.name, p.state, p.year, p.sector, p.lesson ? 'yes' : 'no', p.evidence_level, p.national_status || '', r.metric || '', r.value || '',
      i.reach ?? '', i.reach_unit ?? '', i.annual_cost_cr ?? '', i.outcome_value ?? '', i.outcome_unit ?? '',
      (p.replicated_in || []).map((x) => x.state).join('; '), p.sources.map((s) => s.url).join(' ')]);
  }
  return toCsv(rows);
}

/* ---------- router ---------- */

const TITLES = {
  '': 'India States Playbook: proven in one state, ready for all',
  playbook: 'Playbook · India States Playbook',
  impact: 'Impact builder · India States Playbook',
  states: 'States · India States Playbook',
  precedents: 'Precedents · India States Playbook',
  method: 'Method · India States Playbook',
  contribute: 'Contribute · India States Playbook',
};

let lastRoute = null;
function route() {
  const { parts, params } = parseHash(location.hash);
  const [r = '', arg = ''] = parts;
  const v = view();
  // Replace the node so listeners from the previous view are dropped.
  const fresh = v.cloneNode(false);
  fresh.className = '';
  v.replaceWith(fresh);
  document.title = TITLES[r] || TITLES[''];
  let html;
  switch (r) {
    case '': html = viewHome(); break;
    case 'playbook': html = viewPlaybook(params); break;
    case 'policy': html = viewPolicy(arg); break;
    case 'impact': html = viewImpact(params); break;
    case 'states': html = viewStates(arg); break;
    case 'precedents': html = viewPrecedents(params); break;
    case 'method': html = viewMethod(); break;
    case 'contribute': html = viewContribute(); break;
    default: html = viewNotFound();
  }
  fresh.innerHTML = html;
  if (r === 'playbook') bindPlaybook();
  if (r === 'policy') bindPolicy();
  if (r === 'impact') bindImpact();
  if (r === 'states') bindStates();
  for (const a of document.querySelectorAll('[data-nav]')) {
    if (a.dataset.nav === r || (r === 'policy' && a.dataset.nav === 'playbook')) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  document.querySelector('.site-nav')?.classList.remove('open');
  document.querySelector('.menu-btn')?.setAttribute('aria-expanded', 'false');
  const key = `${r}/${arg}`;
  if (lastRoute !== null && key !== lastRoute) {
    window.scrollTo(0, 0);
    document.getElementById('main').focus({ preventScroll: true });
  }
  lastRoute = key;
}

function initChrome() {
  const btn = document.querySelector('.menu-btn');
  const nav = document.querySelector('.site-nav');
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });
  document.querySelector('.theme-btn').addEventListener('click', () => {
    const root = document.documentElement;
    const cur = root.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = cur === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('isp-theme', next); } catch { /* ignore */ }
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-action="csv"]')) {
      e.preventDefault();
      download('india-states-playbook.csv', policiesCsv(), 'text/csv');
    }
  });
}

async function main() {
  initChrome();
  initTooltips();
  try {
    await load();
  } catch (err) {
    view().innerHTML = `<div class="prose"><h1>Could not load the data</h1><p>${esc(err.message)}</p>
      <p>If you opened index.html straight from disk, browsers block loading the data files. Run <code>node scripts/serve.mjs</code> and open http://localhost:8080.</p></div>`;
    return;
  }
  window.addEventListener('hashchange', route);
  route();
}

main();

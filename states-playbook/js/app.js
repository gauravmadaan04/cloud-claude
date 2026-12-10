// India States Playbook: a static, dependency-free single-page app.
// Routes: #/  #/ideas  #/policy/<id>  #/impact  #/states[/<code>]  #/precedents  #/method  #/contribute
import {
  esc, safeUrl, fmtCount, fmtCrore, fmtRupees, fmtPct, median, uniq,
  parseHash, setQuery, download, toCsv, copyText, initTooltips,
} from './util.js';
import { ideaMap, cartogram, gapChart, dumbbellChart, costBars, seqColor, SEQ_LEGEND } from './charts.js';
import { icon } from './icons.js';
import { REPO_URL, DEFAULT_REPLICATION } from './config.js';

/* ---------- plain-language labels ---------- */

const PROOF = {
  A: { n: 3, label: 'Strong proof', long: 'A careful study compared people who got the policy with similar people who did not (for example a randomised trial). This is the best kind of evidence.' },
  B: { n: 2, label: 'Good proof', long: 'An official or independent evaluation, or strong before-and-after data with a comparison. Good evidence, but not a full study of cause and effect.' },
  C: { n: 1, label: 'Some proof', long: 'Government or reported figures show things improved, but no study has proved that the policy caused it.' },
  Mixed: { n: 1, label: 'Disputed', long: 'Good studies disagree about whether it worked, or it helped in one way and caused harm in another.' },
};
const NAT = {
  none: { label: 'Not in all of India yet', long: 'There is no all-India scheme that does this.', cls: 'gold' },
  partial: { label: 'Only partly all-India', long: 'Some central support exists, but it does not cover everyone the state model covers.', cls: '' },
  'national-weaker': { label: 'All-India version is weaker', long: 'An all-India scheme exists, but it is clearly weaker than the state model.', cls: '' },
};
const SECTOR_ORDER = [
  'Health', 'Education', 'Nutrition & Food', 'Women & Safety', 'Mobility', 'Agriculture', 'Water',
  'Energy & Climate', 'Governance', 'Urban & Sanitation', 'Disaster Resilience', 'Jobs & Livelihoods', 'Social Protection',
];
const COST_BANDS = {
  saves: { label: 'Saves money', test: (c) => c != null && c < 0 },
  low: { label: 'Under ₹1,000 crore a year', test: (c) => c != null && c >= 0 && c < 1000 },
  mid: { label: '₹1,000 to ₹10,000 crore a year', test: (c) => c != null && c >= 1000 && c <= 10000 },
  high: { label: 'Over ₹10,000 crore a year', test: (c) => c != null && c > 10000 },
  unknown: { label: 'Cost not worked out', test: (c) => c == null },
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
  D.policies = (pol.policies || []).map((p) => {
    const q = { results: [], sources: [], why_it_worked: [], replicated_in: [], caveats: [], ...p };
    q.state_code = q.state_code || resolve(q.state);
    q.adopters = uniq((q.replicated_in || []).map((r) => r.code || resolve(r.state)).filter((c) => c && c !== q.state_code));
    q.ev_rank = { A: 0, B: 1, C: 2, Mixed: 3 }[q.evidence_level] ?? 9;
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
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/* ---------- small renderers ---------- */

function proof(lvl, { long = false } = {}) {
  const e = PROOF[lvl];
  if (!e) return '';
  const dots = [1, 2, 3].map((i) => `<i class="${i <= e.n ? 'on' : ''}"></i>`).join('');
  return `<span class="proof" data-ev="${esc(lvl)}" data-tip="${esc(e.long)}" tabindex="0"><span class="dots" aria-hidden="true">${dots}</span>${esc(e.label)}${long ? `<span class="visually-hidden">: ${esc(e.long)}</span>` : ''}</span>`;
}
const natChip = (p) => {
  const n = NAT[p.national_status];
  return n ? `<span class="chip ${n.cls}" data-tip="${esc(n.long)}">${esc(n.label)}</span>` : '';
};
const costText = (c) => (c == null ? 'Cost not worked out yet' : c < 0 ? `Saves ${fmtCrore(-c)} a year` : `${fmtCrore(c)} a year`);

const long = (v) => String(v || '').length > 11;

function headlineResult(p) {
  const i = Number.isInteger(p.headline) ? p.headline : 0;
  return p.results?.[i] || p.results?.[0];
}

/** The big number for cards and the home page: the editor's hero, or the headline result. */
function heroOf(p) {
  if (p.hero?.value) return { value: p.hero.value, label: p.hero.label || '', source: p.hero.source };
  const r = headlineResult(p);
  return r ? { value: r.value, label: r.metric, source: r.source } : null;
}

function card(p) {
  const r = heroOf(p);
  return `
    <article class="card ${p.lesson ? 'lesson' : ''}">
      <div class="card-top">
        <span>${icon(p.sector, { size: 20 })}${esc(p.sector)}</span>
        ${proof(p.evidence_level)}
      </div>
      <h3><a href="#/policy/${esc(p.id)}">${esc(p.name)}</a></h3>
      <p class="short">${esc(p.short)}</p>
      ${r ? `<div class="big"><b${long(r.value) ? ' class="long"' : ''}>${esc(r.value)}</b><span>${esc(r.label)}</span></div>` : ''}
      <div class="card-foot">
        <span class="chip">${icon('pin', { size: 16 })}${esc(p.state)}, ${esc(p.year)}</span>
        ${p.lesson ? '<span class="chip red">Lesson: what went wrong</span>' : `${p.adopters.length ? `<span class="chip">Copied by ${p.adopters.length}</span>` : ''}${natChip(p)}`}
      </div>
    </article>`;
}

function srcRef(p, sid) {
  if (!sid) return '';
  return String(sid).split(/[,\s]+/).filter(Boolean).map((id) => {
    const idx = p.sources.findIndex((s) => s.id === id);
    if (idx < 0) return '';
    return `<sup class="src"><a href="#/policy/${esc(p.id)}" data-jump="src-${esc(id)}" aria-label="Source ${idx + 1}">[${idx + 1}]</a></sup>`;
  }).join('');
}

function sourceList(p) {
  return `<ol class="sources">${p.sources.map((s) => {
    const url = safeUrl(s.url);
    const title = url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(s.title || url)}</a>` : esc(s.title);
    return `<li id="src-${esc(s.id)}">${title}${s.publisher ? `, ${esc(s.publisher)}` : ''}${s.year ? ` (${esc(s.year)})` : ''}${s.type ? `<span class="type">${esc(s.type)}</span>` : ''}</li>`;
  }).join('')}</ol>`;
}

function correctionLink(title) {
  if (!REPO_URL) return '#/contribute';
  return `${REPO_URL}/issues/new?template=data-correction.yml&title=${encodeURIComponent(title)}`;
}

function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}

/* ---------- Home ---------- */

function featuredIdeas() {
  const L = live();
  const fromMeta = (D.meta.featured || []).map((id) => D.byId.get(id)).filter((p) => p && !p.lesson);
  if (fromMeta.length) return fromMeta;
  return [...L].filter((p) => heroOf(p))
    .sort((a, b) => a.ev_rank - b.ev_rank || b.adopters.length - a.adopters.length)
    .slice(0, 8);
}

function storyCard(p, i, n) {
  const r = heroOf(p);
  const others = D.states.length - 1 - p.adopters.length;
  return `
    <div class="story-nav">
      <span class="count">Idea ${i + 1} of ${n}</span>
      <div class="arrows">
        <button class="icon-btn" type="button" data-story="prev" aria-label="Previous idea">${icon('left')}</button>
        <button class="icon-btn" type="button" data-story="next" aria-label="Next idea">${icon('right')}</button>
      </div>
    </div>
    <div class="where">
      <span>${icon('pin', { size: 18 })}${esc(p.state)}</span>
      <span>${icon('clock', { size: 18 })}Since ${esc(p.year)}</span>
      <span>${icon(p.sector, { size: 18 })}${esc(p.sector)}</span>
    </div>
    <h2>${esc(p.name)}</h2>
    ${r ? `<div class="big${long(r.value) ? ' long' : ''}">${esc(r.value)}</div><p class="big-label">${esc(r.label)}</p>` : `<p class="big-label">${esc(p.short)}</p>`}
    <p class="spread">${p.adopters.length
      ? `<b>${plural(p.adopters.length, 'other state', 'other states')}</b> ${p.adopters.length === 1 ? 'has its' : 'have their'} own version. <b>${others}</b> do not yet.`
      : '<b>No other state</b> has copied it yet.'}${p.national_status === 'none' ? ' There is no all-India scheme.' : ''}</p>
    <div class="actions">
      <a class="btn primary" href="#/policy/${esc(p.id)}">Read the full story ${icon('right', { size: 20 })}</a>
      ${proof(p.evidence_level)}
    </div>
    <div class="dots-nav" role="group" aria-label="Choose an idea">
      ${Array.from({ length: n }, (_, k) => `<button type="button" data-story-go="${k}" aria-label="Idea ${k + 1}" ${k === i ? 'aria-current="true"' : ''}></button>`).join('')}
    </div>`;
}

function viewHome() {
  const L = live();
  const F = featuredIdeas();
  const first = F[0];
  const allUrls = new Set();
  for (const p of D.policies) for (const s of p.sources) if (s.url) allUrls.add(s.url);
  for (const d of D.precedents) for (const s of d.sources || []) if (s.url) allUrls.add(s.url);
  const lag = median(D.precedents.map((d) => d.national_year - d.state_year));
  const strong = L.filter((p) => p.evidence_level === 'A' || p.evidence_level === 'B')
    .sort((a, b) => a.ev_rank - b.ev_rank || (b.reach || 0) - (a.reach || 0)).slice(0, 6);
  const gaps = D.context.gaps || [];
  const lessonList = lessons();
  const precTeaser = [...D.precedents]
    .sort((a, b) => (b.link_strength === 'documented') - (a.link_strength === 'documented') || a.state_year - b.state_year).slice(0, 6);
  const origins = uniq(L.map((p) => p.state_code).filter(Boolean));

  return `
    <section class="band indigo hero">
      <div class="wrap">
        <div class="kicker">${icon('sparkle', { size: 20 })}Open source · every number has a source</div>
        <h1>Good ideas from one state can help every Indian.</h1>
        <p class="lede">${L.length} policies that worked in one Indian state, with the proof, what they would do for all of India, and
        the steps to copy them. Where the proof is weak, or a policy failed, we say so.</p>
        ${first ? `
        <div class="hero-grid">
          <div class="hero-map">
            <div id="hero-map">${ideaMap(D.states, { origin: first.state_code, adopters: first.adopters, theme: 'band', nameOf: stateName })}</div>
            <div class="map-legend" aria-hidden="true">
              <span><i style="background:#fff"></i>Started here</span>
              <span><i style="background:#f2b233"></i>Copied it</span>
              <span><i style="background:rgba(255,255,255,.18)"></i>Not yet</span>
            </div>
          </div>
          <div class="story" id="story" aria-live="polite" data-i="0">${storyCard(first, 0, F.length)}</div>
        </div>` : ''}
        <div class="hero-actions">
          <a class="btn gold" href="#/ideas">${icon('grid')}See all ${L.length} ideas</a>
          <a class="btn ghost-light" href="#/states">${icon('pin')}What is my state missing?</a>
          <a class="btn ghost-light" href="#/impact">${icon('calc')}What would it cost India?</a>
        </div>
      </div>
    </section>

    <section class="band">
      <div class="wrap trust">
        <div><span class="bubble">${icon('link', { size: 26 })}</span><div><h3>Every number has a source</h3>
          <p>${allUrls.size} sources: studies, government data, evaluations and news reports. Tap a small number like <b>[1]</b> to see where a figure comes from.</p></div></div>
        <div><span class="bubble">${icon('check', { size: 26 })}</span><div><h3>We tell you how sure we are</h3>
          <p>Every idea has a proof meter, from ${proof('A')} to ${proof('C')}, or <b>Disputed</b> when good studies disagree.</p></div></div>
        <div><span class="bubble">${icon('alert', { size: 26 })}</span><div><h3>We show what failed too</h3>
          <p>${plural(lessonList.length, 'well-known policy', 'well-known policies')} that did not work, or came at a cost, so others can avoid the same mistakes.</p></div></div>
      </div>
    </section>

    ${gaps.length ? `
    <section class="band tint">
      <div class="wrap">
        <div class="section-head">
          <div><div class="kicker">${icon('chart', { size: 20 })}Why this matters</div><h2>Same country. Very different lives.</h2></div>
          <p>Where you live in India still shapes how likely your baby is to survive, how well your children read and what you earn.
          Each row shows the best state, India as a whole and the state furthest behind.</p>
        </div>
        <div class="chart">${gapChart(gaps)}
          <p class="caveat">States differ in income, history and geography, so not all of each gap is down to policy. But a good part of it is, and many of the policies behind the best results are in this playbook.</p>
        </div>
        ${(D.context.gap_math || []).length ? `<div class="whatif">${D.context.gap_math.map((g) => `
          <div><b>${esc(g.value)}</b><p>${esc(g.label)}</p><p class="src">${esc(g.detail)} ${safeUrl(g.source?.url) ? `<a href="${esc(safeUrl(g.source.url))}" target="_blank" rel="noopener">Source</a>` : ''}</p></div>`).join('')}</div>` : ''}
      </div>
    </section>` : ''}

    <section class="band">
      <div class="wrap">
        <div class="section-head">
          <div><div class="kicker">${icon('grid', { size: 20 })}Choose a topic</div><h2>What do you care about?</h2></div>
          <p>The ideas come from ${plural(origins.length, 'state', 'states and union territories')} across India.</p>
        </div>
        <div class="topics">${sectorsPresent().map((s) => {
          const n = L.filter((p) => p.sector === s).length;
          return n ? `<a class="topic" href="#/ideas?topic=${encodeURIComponent(s)}"><span class="bubble">${icon(s, { size: 26 })}</span><span><b>${esc(s)}</b><span>${plural(n, 'idea', 'ideas')}</span></span></a>` : '';
        }).join('')}</div>
      </div>
    </section>

    <section class="band tint">
      <div class="wrap">
        <div class="section-head">
          <div><div class="kicker">${icon('check', { size: 20 })}Strongest proof</div><h2>Proven in one state. Not yet in all.</h2></div>
          <p>These ideas have the best evidence: careful studies or proper evaluations, not just claims.</p>
        </div>
        <div class="grid">${strong.map(card).join('')}</div>
        <p style="margin-top:22px"><a class="btn primary" href="#/ideas">See all ${L.length} ideas ${icon('right', { size: 20 })}</a></p>
      </div>
    </section>

    ${precTeaser.length ? `
    <section class="band">
      <div class="wrap">
        <div class="section-head">
          <div><div class="kicker">${icon('history', { size: 20 })}It has happened before</div><h2>Many all-India schemes began in one state</h2></div>
          <p>A guaranteed job scheme began in Maharashtra decades before the national one. The question is how long the rest of India waits${Number.isFinite(lag) ? `: in the cases we found, the typical wait was <b>${lag} years</b>` : ''}.</p>
        </div>
        <div class="chart">${dumbbellChart(precTeaser)}</div>
        <p style="margin-top:22px"><a class="btn" href="#/precedents">See all ${D.precedents.length} cases ${icon('right', { size: 20 })}</a></p>
      </div>
    </section>` : ''}

    ${lessonList.length ? `
    <section class="band tint">
      <div class="wrap">
        <div class="section-head">
          <div><div class="kicker" style="color:var(--kumkum)">${icon('alert', { size: 20 })}Lessons</div><h2>What did not work, or came at a cost</h2></div>
          <p>A list of only successes would be an advertisement. These well-known policies show what to fix before copying.</p>
        </div>
        <div class="grid">${lessonList.map(card).join('')}</div>
      </div>
    </section>` : ''}

    <section class="band indigo">
      <div class="wrap cta">
        <div><h2>Take one idea to your state.</h2>
          <p>Every idea prints as a short brief for your MLA, MP, panchayat or district office, with the proof, the cost, the steps and the sources.</p></div>
        <div class="hero-actions">
          <a class="btn gold" href="#/states">${icon('pin')}Find my state</a>
          <a class="btn ghost-light" href="#/contribute">${icon('heart')}Help improve this</a>
        </div>
      </div>
    </section>`;
}

function bindHome() {
  const F = featuredIdeas();
  const box = view().querySelector('#story');
  if (!box || !F.length) return;
  const show = (i) => {
    const k = (i + F.length) % F.length;
    const p = F[k];
    box.dataset.i = String(k);
    box.innerHTML = storyCard(p, k, F.length);
    view().querySelector('#hero-map').innerHTML = ideaMap(D.states, { origin: p.state_code, adopters: p.adopters, theme: 'band', nameOf: stateName });
  };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-story], [data-story-go]');
    if (!b) return;
    const i = Number(box.dataset.i);
    const dir = b.dataset.story;
    if (dir === 'prev') show(i - 1);
    else if (dir === 'next') show(i + 1);
    else show(Number(b.dataset.storyGo));
    box.querySelector(dir ? `[data-story="${dir}"]` : `[data-story-go="${box.dataset.i}"]`)?.focus();
  });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { show(Number(box.dataset.i) - 1); box.querySelector('[data-story="prev"]')?.focus(); }
    if (e.key === 'ArrowRight') { show(Number(box.dataset.i) + 1); box.querySelector('[data-story="next"]')?.focus(); }
  });
}

/* ---------- All ideas ---------- */

function filterPolicies(params) {
  const q = (params.get('q') || '').trim().toLowerCase();
  const topic = params.get('topic') || '';
  const state = params.get('state') || '';
  const mine = params.get('missing') || '';
  const ev = params.get('proof') || '';
  const nat = params.get('nat') || '';
  const cost = params.get('cost') || '';
  const showLessons = params.get('lessons') === '1';
  const sort = params.get('sort') || 'proof';
  let list = D.policies.filter((p) => (showLessons ? true : !p.lesson));
  if (topic) list = list.filter((p) => p.sector === topic);
  if (state) list = list.filter((p) => p.state_code === state);
  if (mine) list = list.filter((p) => !p.lesson && p.state_code !== mine && !p.adopters.includes(mine));
  if (ev) list = list.filter((p) => p.evidence_level === ev);
  if (nat) list = list.filter((p) => p.national_status === nat);
  if (cost && COST_BANDS[cost]) list = list.filter((p) => COST_BANDS[cost].test(p.cost_cr));
  if (q) {
    const words = q.split(/\s+/).filter(Boolean);
    list = list.filter((p) => {
      const hay = [p.name, p.official_name, p.short, p.summary, p.state, p.sector, ...(p.tags || []), ...(p.results || []).map((r) => `${r.metric} ${r.detail}`)]
        .join(' ').toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }
  const by = {
    proof: (a, b) => a.ev_rank - b.ev_rank || (b.reach || 0) - (a.reach || 0),
    reach: (a, b) => (b.reach || 0) - (a.reach || 0),
    cost: (a, b) => (a.cost_cr ?? Infinity) - (b.cost_cr ?? Infinity),
    newest: (a, b) => b.year - a.year,
    oldest: (a, b) => a.year - b.year,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  list.sort(by[sort] || by.proof);
  return list;
}

const ADV = ['state', 'missing', 'proof', 'nat', 'cost', 'sort', 'lessons'];

function viewIdeas(params) {
  const sel = (name, opts, label, first = 'Any') => `
    <div class="field"><label for="f-${name}">${label}</label>
      <select id="f-${name}" name="${name}">
        ${first ? `<option value="">${first}</option>` : ''}
        ${opts.map(([v, t]) => `<option value="${esc(v)}" ${params.get(name) === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}
      </select></div>`;
  const originCodes = uniq(D.policies.map((p) => p.state_code).filter(Boolean)).sort((a, b) => stateName(a).localeCompare(stateName(b)));
  const allStates = [...D.states].sort((a, b) => a.name.localeCompare(b.name)).map((s) => [s.code, s.name]);
  const topic = params.get('topic') || '';
  const L = live();
  const advOpen = ADV.some((k) => params.get(k));
  return `
    <section class="page-head">
      <div class="wrap">
        <div class="kicker">${icon('grid', { size: 20 })}All ideas</div>
        <h1>Policies that worked in one state</h1>
        <p class="lede">Search, or choose a topic. Open any idea for the proof, what it would do for all of India and the steps to copy it.</p>
        <form class="ideas-form" role="search" onsubmit="return false">
          <div class="searchbox">${icon('search', { size: 24 })}
            <label class="visually-hidden" for="f-q">Search ideas</label>
            <input id="f-q" type="search" name="q" autocomplete="off" placeholder="Try: girls, mothers, water, ration, buses" value="${esc(params.get('q') || '')}">
          </div>
          <div class="chips-row" role="group" aria-label="Topic">
            <button type="button" class="chip-btn" data-topic="" aria-pressed="${!topic}">All topics <span class="n">${L.length}</span></button>
            ${sectorsPresent().map((s) => {
              const n = L.filter((p) => p.sector === s).length;
              return n ? `<button type="button" class="chip-btn" data-topic="${esc(s)}" aria-pressed="${topic === s}">${icon(s, { size: 18 })}${esc(s)} <span class="n">${n}</span></button>` : '';
            }).join('')}
          </div>
          <details class="more" ${advOpen ? 'open' : ''}>
            <summary>${icon('down', { size: 20 })}More ways to filter</summary>
            <div class="filters">
              ${sel('missing', allStates, 'Not yet in my state', 'Choose your state')}
              ${sel('state', originCodes.map((c) => [c, stateName(c)]), 'Started in')}
              ${sel('proof', Object.entries(PROOF).map(([k, v]) => [k, v.label]), 'How sure are we?')}
              ${sel('nat', Object.entries(NAT).map(([k, v]) => [k, v.label]), 'All-India status')}
              ${sel('cost', Object.entries(COST_BANDS).map(([k, v]) => [k, v.label]), 'Cost for all of India')}
              ${sel('sort', [['proof', 'Strongest proof first'], ['reach', 'Most people helped'], ['cost', 'Cheapest first'], ['newest', 'Newest first'], ['oldest', 'Oldest first'], ['name', 'A to Z']], 'Order', '')}
              <label class="check"><input type="checkbox" name="lessons" ${params.get('lessons') === '1' ? 'checked' : ''}> Also show lessons (what did not work)</label>
            </div>
          </details>
        </form>
      </div>
    </section>
    <div class="wrap">
      <div class="result-bar"><span class="count" id="count" aria-live="polite"></span>
        <span style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn small" type="button" data-action="reset">${icon('close', { size: 18 })}Clear</button>
          <button class="btn small" type="button" data-action="csv-filtered">Download list (CSV)</button>
        </span></div>
      <div id="results" class="grid"></div>
      <div class="legend-strip" aria-label="What the proof meter means">
        ${Object.keys(PROOF).map((k) => `<span>${proof(k)} ${esc(PROOF[k].long.split('.')[0])}.</span>`).join('')}
      </div>
      <div style="height:56px"></div>
    </div>`;
}

function bindIdeas() {
  const form = view().querySelector('.ideas-form');
  let topic = parseHash(location.hash).params.get('topic') || '';
  const render = () => {
    const params = new URLSearchParams();
    const q = form.elements.q.value.trim();
    if (q) params.set('q', q);
    if (topic) params.set('topic', topic);
    for (const el of form.querySelectorAll('select, input[type=checkbox]')) {
      if (el.type === 'checkbox') { if (el.checked) params.set(el.name, '1'); } else if (el.value) params.set(el.name, el.value);
    }
    if (params.get('sort') === 'proof') params.delete('sort');
    setQuery('ideas', params);
    for (const b of form.querySelectorAll('[data-topic]')) b.setAttribute('aria-pressed', String(b.dataset.topic === topic));
    const list = filterPolicies(params);
    const mine = params.get('missing');
    view().querySelector('#results').innerHTML = list.length ? list.map(card).join('')
      : '<div class="empty">No ideas match. <button class="btn small" type="button" data-action="reset">Clear the filters</button></div>';
    view().querySelector('#count').textContent = `${plural(list.length, 'idea', 'ideas')}${mine ? ` not yet recorded in ${stateName(mine)}` : ''}`;
    return list;
  };
  let t;
  form.addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(render, e.target.type === 'search' ? 160 : 0); });
  view().addEventListener('click', (e) => {
    const tb = e.target.closest('[data-topic]');
    if (tb) { topic = tb.dataset.topic; render(); return; }
    const a = e.target.closest('[data-action]');
    if (!a) return;
    if (a.dataset.action === 'reset') {
      topic = '';
      form.elements.q.value = '';
      for (const el of form.querySelectorAll('select')) el.value = el.name === 'sort' ? 'proof' : '';
      for (const el of form.querySelectorAll('input[type=checkbox]')) el.checked = false;
      render();
    }
    if (a.dataset.action === 'csv-filtered') download('india-states-playbook-ideas.csv', policiesCsv(render()), 'text/csv');
  });
  render();
}

/* ---------- One idea ---------- */

function oneMinute(p) {
  const r = heroOf(p);
  const n = NAT[p.national_status];
  const nn = String(p.national_note || '').split(/(?<=\.)\s/)[0];
  const rows = [
    ['text', 'What is it?', esc(p.short)],
    ['pin', 'Where and when?', `Started in <b>${esc(p.state)}</b> in <b>${esc(p.year)}</b>.${p.status_2026 ? ` Now: ${esc(p.status_2026)}` : ''}`],
    ['chart', p.lesson ? 'What happened?' : 'What changed?', r ? `<b>${esc(r.value)}</b> ${esc(r.label)}${srcRef(p, r.source)}` : 'See the results below.'],
  ];
  if (!p.lesson) {
    rows.push(['flag', 'Does all of India have it?', `${n ? `<b>${esc(n.label)}.</b> ` : ''}${esc(nn)}`]);
    rows.push(['rupee', 'What would it cost India?', esc(costText(p.cost_cr))]);
  }
  rows.push(['check', 'How sure are we?', `${proof(p.evidence_level)} <span class="muted">${esc(PROOF[p.evidence_level]?.long || '')}</span>`]);
  return rows;
}

function speakText(p) {
  const tmp = document.createElement('div');
  const parts = [`${p.name}.`];
  for (const [, q, a] of oneMinute(p)) {
    tmp.innerHTML = a;
    tmp.querySelectorAll('sup').forEach((s) => s.remove());
    parts.push(`${q} ${tmp.textContent.trim()}`);
  }
  return parts.join(' ').replace(/₹/g, ' rupees ').replace(/\s+/g, ' ');
}

function viewPolicy(id) {
  const p = D.byId.get(id);
  if (!p) return viewNotFound();
  document.title = `${p.name} (${p.state}) · India States Playbook`;
  const imp = p.impact || {};
  const sc = p.scaling || {};
  const pb = p.playbook || {};
  const repl = DEFAULT_REPLICATION;
  const adopters = p.replicated_in || [];
  const notYet = D.states.length - 1 - p.adopters.length;
  const canSpeak = 'speechSynthesis' in window;
  const sectionHead = (ic, text) => `<h2><span class="bubble">${icon(ic, { size: 24 })}</span>${text}</h2>`;

  return `
    <section class="policy-hero">
      <div class="wrap">
        <nav class="crumbs" aria-label="Breadcrumb"><a href="#/ideas">All ideas</a> › <a href="#/ideas?topic=${encodeURIComponent(p.sector)}">${esc(p.sector)}</a></nav>
        ${p.lesson ? `<div class="notice">${icon('alert', { size: 24 })}<p><strong>This is a lesson, not a model.</strong> It is here because of what went wrong or what it cost, so that others can avoid the same mistakes.</p></div>` : ''}
        <h1>${esc(p.name)}</h1>
        ${p.official_name && p.official_name !== p.name ? `<p class="official">Official name: ${esc(p.official_name)}</p>` : ''}
        <p class="lede">${esc(p.short)}</p>
        <div class="meta">
          <span class="chip">${icon('pin', { size: 16 })}${esc(p.state)}, since ${esc(p.year)}</span>
          <span class="chip">${icon(p.sector, { size: 16 })}${esc(p.sector)}</span>
          ${proof(p.evidence_level)}
          ${p.lesson ? '' : natChip(p)}
        </div>
      </div>
    </section>

    <div class="wrap policy-layout">
      <div>
        <section class="oneminute" aria-labelledby="om-h">
          <div class="om-head">
            <h2 id="om-h">In one minute</h2>
            ${canSpeak ? `<button class="btn small" type="button" data-action="listen" aria-pressed="false">${icon('speaker', { size: 20 })}<span>Listen</span></button>` : ''}
          </div>
          <dl>${oneMinute(p).map(([ic, q, a]) => `<dt>${icon(ic, { size: 20 })}${q}</dt><dd>${a}</dd>`).join('')}</dl>
        </section>

        <section>
          ${sectionHead('chart', p.lesson ? 'What the numbers show' : 'What changed, in numbers')}
          <div class="results">
            ${p.results.map((r) => `
              <div class="result">
                <div class="value${String(r.value || '').length > 16 ? ' long' : ''}">${esc(r.value)}</div>
                <div class="metric">${esc(r.metric)}${srcRef(p, r.source)}</div>
                <p>${esc(r.detail)}</p>
                ${r.verified === false ? `<div class="unverified" data-tip="We could not confirm this number on the source page itself. Treat it as a lead and check the source.">${icon('alert', { size: 16 })}Not independently checked</div>` : ''}
              </div>`).join('')}
          </div>
          ${p.evidence_note ? `<div class="callout">${icon('check', { size: 22 })}<p><strong>${esc(PROOF[p.evidence_level]?.label || '')}.</strong> ${esc(p.evidence_note)}</p></div>` : ''}
        </section>

        ${p.why_it_worked.length ? `<section>${sectionHead(p.lesson ? 'alert' : 'sparkle', p.lesson ? 'What went wrong, and why' : 'Why it worked')}<ul class="ticks ${p.lesson ? 'risks' : ''}">${p.why_it_worked.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></section>` : ''}

        <section>
          ${sectionHead('map', 'Which states do this?')}
          <div class="spread-row">
            <div>${ideaMap(D.states, { origin: p.state_code, adopters: p.adopters, theme: 'plain', nameOf: stateName, size: 52 })}
              <div class="map-legend" aria-hidden="true"><span><i style="background:var(--indigo)"></i>Started here</span><span><i style="background:var(--turmeric)"></i>Has a version</span><span><i style="background:var(--bin0)"></i>Not yet recorded</span></div>
            </div>
            <div class="spread-nums">
              <div><b style="color:var(--indigo)">1</b><span>state started it: <strong>${esc(p.state)}</strong></span></div>
              <div><b style="color:var(--turmeric-ink)">${p.adopters.length}</b><span>other ${p.adopters.length === 1 ? 'state has its' : 'states have their'} own version</span></div>
              <div><b class="muted">${notYet}</b><span>states and union territories have no version on record</span></div>
            </div>
          </div>
          ${adopters.length ? `<ul class="ticks" style="margin-top:18px">${adopters.map((r) => `<li><strong>${esc(r.state)}</strong>${r.scheme ? `: ${esc(r.scheme)}` : ''}${r.year ? ` (${esc(r.year)})` : ''}${srcRef(p, r.source)}</li>`).join('')}</ul>` : ''}
          <p class="small muted">“Not yet recorded” means our sources do not show a version there. If your state runs one, <a href="${esc(correctionLink(`Adoption: ${p.name}`))}">tell us</a>.</p>
        </section>

        ${p.lesson ? '' : `
        <section>
          <div class="national-box">
            <h3>${icon('people', { size: 24 })} If all of India did this</h3>
            ${p.national_note ? `<p>${esc(p.national_note)}</p>` : ''}
            <div class="nums">
              ${imp.reach ? `<div><b>${fmtCount(imp.reach)}</b><span>${esc(imp.reach_unit || 'people reached')}</span></div>` : ''}
              <div><b>${imp.annual_cost_cr == null ? '?' : fmtCrore(Math.abs(imp.annual_cost_cr))}</b><span>${imp.annual_cost_cr == null ? 'cost not worked out yet' : imp.annual_cost_cr < 0 ? 'saved each year' : 'cost each year'}</span></div>
              ${imp.outcome_value != null ? `<div><b>${fmtCount(imp.outcome_value * repl / 100)}</b><span>${esc(imp.outcome_unit || '')}, if other states get half the result</span></div>` : ''}
            </div>
            <details class="how">
              <summary>${icon('down', { size: 20 })}How we worked this out</summary>
              ${sc.target_group ? `<p><strong>Who would benefit:</strong> ${esc(sc.target_group)}${sc.target_population ? `, about ${fmtCount(sc.target_population)} ${esc(sc.target_unit || '')}` : ''}${srcRef(p, sc.target_source)}.</p>` : ''}
              ${sc.unit_cost_inr ? `<p><strong>Cost per person or unit:</strong> ${fmtRupees(sc.unit_cost_inr)} (${esc(sc.unit_cost_basis || '')}).</p>` : ''}
              ${imp.cost_note ? `<p><strong>Cost:</strong> ${esc(imp.cost_note)}</p>` : ''}
              ${imp.outcome_note ? `<p><strong>Result:</strong> ${esc(imp.outcome_note)}</p>` : ''}
              ${sc.national_estimate ? `<p>${esc(sc.national_estimate)}</p>` : ''}
              <p>We assume other states get <strong>${repl}%</strong> of the result ${esc(p.state)} got, because results usually shrink when a programme is copied at scale.
              Costs are not reduced. You can change this in the <a href="#/impact?p=${esc(p.id)}">impact calculator</a>. More in <a href="#/method">How we check</a>.</p>
            </details>
          </div>
        </section>

        <section>
          ${sectionHead('steps', 'How to do it')}
          ${pb.owner || pb.vehicle || pb.time_to_impact ? `<dl class="kv" style="margin-bottom:22px">
            ${pb.owner ? `<dt>Who leads</dt><dd>${esc(pb.owner)}</dd>` : ''}
            ${pb.vehicle ? `<dt>How it is set up</dt><dd>${esc(pb.vehicle)}</dd>` : ''}
            ${pb.time_to_impact ? `<dt>When results show</dt><dd>${esc(pb.time_to_impact)}</dd>` : ''}
          </dl>` : ''}
          ${(pb.steps || []).length ? `<ol class="steps">${pb.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
          <div class="two-col" style="margin-top:12px">
            ${(pb.kpis || []).length ? `<div class="panel"><h3>${icon('chart', { size: 22 })}Numbers to track</h3><ul class="ticks">${pb.kpis.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
            ${(pb.risks || []).length ? `<div class="panel"><h3>${icon('alert', { size: 22 })}Risks to plan for</h3><ul class="ticks risks">${pb.risks.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
          </div>
        </section>`}

        ${p.caveats.length ? `<section>${sectionHead('alert', 'Be careful about')}<div class="callout warn">${icon('alert', { size: 22 })}<ul class="ticks risks">${p.caveats.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div></section>` : ''}

        <p class="print-only">From the India States Playbook (open data, CC BY 4.0). Live page with any corrections: ${esc(location.href.split('#')[0])}#/policy/${esc(p.id)}</p>
        <section>${sectionHead('book', 'Sources')}${sourceList(p)}
          <p class="small muted">Spotted a mistake? <a href="${esc(correctionLink(`Correction: ${p.name}`))}">Suggest a correction</a>.</p></section>
      </div>

      <aside class="aside">
        ${p.lesson ? '' : `<button class="btn primary block" type="button" data-action="add-pack">${icon('plus')}Add to calculator</button>`}
        <button class="btn block" type="button" data-action="print">${icon('print')}Print as a brief</button>
        <button class="btn block" type="button" data-action="copy-link">${icon('link')}Copy link</button>
        <a class="btn block" href="${esc(correctionLink(`Correction: ${p.name}`))}" ${REPO_URL ? 'target="_blank" rel="noopener"' : ''}>${icon('flag')}Suggest a correction</a>
        <div class="glance">
          <h3>At a glance</h3>
          <dl class="kv">
            <dt>Started in</dt><dd>${esc(p.state)}</dd>
            <dt>Since</dt><dd>${esc(p.year)}</dd>
            <dt>Proof</dt><dd>${esc(PROOF[p.evidence_level]?.label || '')}</dd>
            <dt>Copied by</dt><dd>${plural(p.adopters.length, 'state', 'states')}</dd>
            ${p.lesson ? '' : `<dt>Cost for India</dt><dd>${esc(costText(p.cost_cr))}</dd>`}
          </dl>
        </div>
      </aside>
    </div>`;
}

function bindPolicy(id) {
  const p = D.byId.get(id);
  view().addEventListener('click', async (e) => {
    const j = e.target.closest('[data-jump]');
    if (j) {
      e.preventDefault();
      const el = document.getElementById(j.dataset.jump);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('flash');
        setTimeout(() => el.classList.remove('flash'), 1800);
      }
      return;
    }
    const a = e.target.closest('[data-action]');
    if (!a || !p) return;
    const act = a.dataset.action;
    if (act === 'print') window.print();
    if (act === 'copy-link') {
      const ok = await copyText(location.href);
      toast(ok ? 'Link copied' : 'Could not copy the link');
    }
    if (act === 'add-pack') {
      const pack = new Set(readPack() || []);
      pack.add(p.id);
      savePack([...pack]);
      toast(`Added. ${plural(pack.size, 'idea', 'ideas')} in your calculator.`);
      location.hash = `#/impact?p=${[...pack].join(',')}`;
    }
    if (act === 'listen') {
      const synth = window.speechSynthesis;
      const set = (on) => {
        a.setAttribute('aria-pressed', String(on));
        a.innerHTML = `${icon(on ? 'stop' : 'speaker', { size: 20 })}<span>${on ? 'Stop' : 'Listen'}</span>`;
      };
      if (synth.speaking) { synth.cancel(); set(false); return; }
      const u = new SpeechSynthesisUtterance(speakText(p));
      const voices = synth.getVoices();
      const v = voices.find((x) => /en[-_]IN/i.test(x.lang)) || voices.find((x) => /^en/i.test(x.lang));
      if (v) u.voice = v;
      u.lang = v?.lang || 'en-IN';
      u.rate = 0.92;
      u.onend = () => set(false);
      u.onerror = () => set(false);
      synth.speak(u);
      set(true);
    }
  });
}

/* ---------- Impact calculator ---------- */

function readPack() {
  try { return JSON.parse(localStorage.getItem('isp-pack') || 'null') || null; } catch { return null; }
}
function savePack(ids) {
  try { localStorage.setItem('isp-pack', JSON.stringify(ids)); } catch { /* private mode */ }
}

const PRESETS = [
  { key: 'strong', label: 'Strongest proof', pick: (p) => p.evidence_level === 'A' || p.evidence_level === 'B' },
  { key: 'women', label: 'Women and girls', pick: (p) => p.sector === 'Women & Safety' || /\b(girls?|women|woman|maternal|mothers?|widows?)\b/i.test(`${p.name} ${p.short}`) },
  { key: 'health', label: 'Health and food', pick: (p) => p.sector === 'Health' || p.sector === 'Nutrition & Food' },
  { key: 'cheap', label: 'Low cost', pick: (p) => p.cost_cr != null && p.cost_cr >= 0 && p.cost_cr < 1000 },
  { key: 'savers', label: 'Saves money', pick: (p) => p.cost_cr != null && p.cost_cr < 0 },
  { key: 'all', label: 'Everything', pick: () => true },
];

function viewImpact(params) {
  const L = live();
  const fromUrl = (params.get('p') || '').split(',').filter((id) => D.byId.has(id));
  const saved = (readPack() || []).filter((id) => D.byId.has(id));
  const initial = fromUrl.length ? fromUrl : saved.length ? saved : L.filter(PRESETS[0].pick).map((p) => p.id);
  const repl = Math.min(100, Math.max(10, Number(params.get('r')) || DEFAULT_REPLICATION));
  const bySector = SECTOR_ORDER.map((s) => [s, L.filter((p) => p.sector === s)]).filter(([, l]) => l.length);
  return `
    <section class="page-head">
      <div class="wrap">
        <div class="kicker">${icon('calc', { size: 20 })}Impact calculator</div>
        <h1>What if every state did it?</h1>
        <p class="lede">Choose ideas. See what they would cost each year, how many people they would reach and what they could achieve,
        under an assumption you can change.</p>
      </div>
    </section>
    <div class="wrap impact-layout">
      <div>
        <h2 class="step-h">1. Start with a ready-made package</h2>
        <div class="presets" role="group" aria-label="Ready-made packages">
          ${PRESETS.map((k) => {
            const n = L.filter(k.pick).length;
            return n ? `<button class="preset" type="button" data-preset="${k.key}" aria-pressed="false"><b>${esc(k.label)}</b><span>${plural(n, 'idea', 'ideas')}</span></button>` : '';
          }).join('')}
        </div>
        <h2 class="step-h">2. Or tick ideas yourself
          <button class="btn small" type="button" data-preset="none">${icon('close', { size: 18 })}Untick all</button></h2>
        <div class="picker" id="picker">
          ${bySector.map(([s, list]) => `
            <h3>${icon(s, { size: 20 })}${esc(s)}</h3>
            ${list.map((p) => `
              <label class="pick">
                <input type="checkbox" value="${esc(p.id)}" ${initial.includes(p.id) ? 'checked' : ''}>
                <span><span class="name">${esc(p.name)}</span><span class="sub">${esc(p.state)} · ${esc(PROOF[p.evidence_level]?.label || '')}</span></span>
                <span class="cost">${p.cost_cr == null ? 'not costed' : p.cost_cr < 0 ? `saves ${fmtCrore(-p.cost_cr)}` : fmtCrore(p.cost_cr)}</span>
              </label>`).join('')}`).join('')}
        </div>
      </div>
      <div class="summary">
        <div class="sticky-sum" aria-hidden="true"><span id="ss-n"></span><b id="ss-c"></b></div>
        <div class="slider-box">
          <label for="repl">3. How well will other states copy it?</label>
          <p class="small muted" style="margin:0 0 4px">Results usually shrink when a programme is copied at scale. We start at 50%: half the result the first state got. Costs are not reduced.</p>
          <div class="slider-row"><input id="repl" type="range" min="10" max="100" step="5" value="${repl}" aria-describedby="repl-help"><output for="repl" id="repl-out">${repl}%</output></div>
          <div class="slider-marks" id="repl-help"><span>10%: much worse</span><span>100%: just as well</span></div>
        </div>
        <div id="impact-out"></div>
      </div>
    </div>`;
}

function bindImpact() {
  const picker = view().querySelector('#picker');
  const slider = view().querySelector('#repl');
  const out = view().querySelector('#impact-out');
  const fiscal = D.context.fiscal || {};
  const pop = fiscal.population || null;
  const markPreset = (ids) => {
    const set = new Set(ids);
    for (const b of view().querySelectorAll('.preset')) {
      const k = PRESETS.find((x) => x.key === b.dataset.preset);
      const want = live().filter(k.pick).map((p) => p.id);
      b.setAttribute('aria-pressed', String(want.length === set.size && want.every((id) => set.has(id))));
    }
  };
  const render = () => {
    const ids = [...picker.querySelectorAll('input:checked')].map((i) => i.value);
    const repl = Number(slider.value);
    view().querySelector('#repl-out').textContent = `${repl}%`;
    slider.style.setProperty('--fill', `${((repl - 10) / 90) * 100}%`);
    savePack(ids);
    markPreset(ids);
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
    const pctExp = fiscal.gg_exp_cr ? (net / fiscal.gg_exp_cr) * 100 : null;
    const pctGdp = fiscal.gdp_cr ? (net / fiscal.gdp_cr) * 100 : null;
    const perHead = pop ? (Math.abs(net) * 1e7) / pop : null;
    const bars = costed.filter((p) => p.cost_cr !== 0).sort((a, b) => Math.abs(b.cost_cr) - Math.abs(a.cost_cr))
      .map((p) => ({ label: p.name, value: p.cost_cr, href: `#/policy/${p.id}` }));
    view().querySelector('#ss-n').textContent = plural(sel.length, 'idea', 'ideas');
    view().querySelector('#ss-c').textContent = net < 0 ? `saves ${fmtCrore(-net)} a year` : `${fmtCrore(net)} a year`;
    out.innerHTML = !sel.length ? '<div class="empty">Choose at least one idea, or start with a ready-made package.</div>' : `
      <div class="totals" aria-live="polite">
        <div><span class="l">Ideas chosen</span><b>${sel.length}</b><div class="d">${notCosted ? `${notCosted} without a cost estimate` : 'All have a cost estimate'}</div></div>
        <div><span class="l">${net < 0 ? 'Saves each year' : 'Cost each year'}</span><b>${fmtCrore(Math.abs(net))}</b>
          <div class="d">${perHead != null ? `About ${fmtRupees(perHead)} per Indian a year. ` : ''}${pctExp != null ? `${fmtPct(Math.abs(pctExp), 2)} of what all governments spend.` : ''}</div></div>
        <div><span class="l">People and places reached</span><b>${fmtCount(reach)}</b><div class="d">Added up across ideas, so one person can count more than once</div></div>
      </div>
      <div class="chart" style="margin-top:16px">
        <h3>What to expect at ${repl}% of the first state’s result</h3>
        <p class="sub">Results are in different units, so they are listed, not added up.</p>
        <div class="table-wrap" style="border:0">
          <table class="stack">
            <thead><tr><th>Idea</th><th>Expected result each year</th><th class="num">Cost each year</th></tr></thead>
            <tbody>${sel.map((p) => {
              const i = p.impact || {};
              const res = i.outcome_value != null ? `<span class="res">${fmtCount(i.outcome_value * repl / 100)}</span> ${esc(i.outcome_unit || '')}` : `<span class="muted">${esc(i.outcome_unit ? `Not counted: ${i.outcome_unit}` : 'Not counted')}</span>`;
              return `<tr><td><a href="#/policy/${esc(p.id)}"><b>${esc(p.name)}</b></a><br><span class="small muted">${esc(p.state)} · ${esc(PROOF[p.evidence_level]?.label || '')}</span></td><td data-l="Result">${res}</td><td class="num" data-l="Cost">${p.cost_cr == null ? '–' : p.cost_cr < 0 ? `saves ${fmtCrore(-p.cost_cr)}` : fmtCrore(p.cost_cr)}</td></tr>`;
            }).join('')}</tbody>
          </table>
        </div>
      </div>
      ${bars.length ? `<div class="chart" style="margin-top:16px"><h3>Yearly cost of each idea</h3><p class="sub">For all of India, before subtracting what states already spend.</p>${costBars(bars)}</div>` : ''}
      <div class="panel" style="margin-top:16px">
        <p class="small" style="margin:0 0 12px">For scale: ${fiscal.gg_exp_cr ? `the Union and state governments together spend about ${fmtCrore(fiscal.gg_exp_cr)} a year (${esc(fiscal.gg_exp_year || '')})` : ''}${fiscal.gdp_cr ? `, and India’s GDP is about ${fmtCrore(fiscal.gdp_cr)} (${esc(fiscal.gdp_year || '')})` : ''}.
        ${pctGdp != null ? `This package is ${fmtPct(Math.abs(pctGdp), 2)} of GDP.` : ''} ${fiscal.note ? esc(fiscal.note) : ''}</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn small" type="button" data-action="share">${icon('link', { size: 18 })}Copy link to this package</button>
          <button class="btn small" type="button" data-action="csv-pack">Download (CSV)</button>
        </div>
      </div>`;
    out.dataset.ids = ids.join(',');
    out.dataset.repl = String(repl);
  };
  picker.addEventListener('change', render);
  slider.addEventListener('input', render);
  view().addEventListener('click', async (e) => {
    const pr = e.target.closest('[data-preset]');
    if (pr) {
      const k = PRESETS.find((x) => x.key === pr.dataset.preset);
      for (const box of picker.querySelectorAll('input')) box.checked = k ? k.pick(D.byId.get(box.value)) : false;
      render();
      return;
    }
    const a = e.target.closest('[data-action]');
    if (!a) return;
    if (a.dataset.action === 'share') {
      const ok = await copyText(location.href);
      toast(ok ? 'Link copied' : 'Could not copy the link');
    }
    if (a.dataset.action === 'csv-pack') {
      const repl = Number(out.dataset.repl);
      const rows = [['id', 'idea', 'started_in', 'proof', 'reach', 'reach_unit', 'annual_cost_inr_crore', `expected_result_at_${repl}pct`, 'result_unit']];
      for (const id of out.dataset.ids.split(',').filter(Boolean)) {
        const p = D.byId.get(id);
        const i = p.impact || {};
        rows.push([p.id, p.name, p.state, PROOF[p.evidence_level]?.label || p.evidence_level, i.reach ?? '', i.reach_unit ?? '', p.cost_cr ?? '',
          i.outcome_value != null ? Math.round(i.outcome_value * repl / 100) : '', i.outcome_unit ?? '']);
      }
      download('national-package.csv', toCsv(rows), 'text/csv');
    }
  });
  render();
}

/* ---------- My state ---------- */

function stateRecord(code) {
  const L = live();
  const origin = L.filter((p) => p.state_code === code);
  const adopted = L.filter((p) => p.adopters.includes(code));
  const opps = L.filter((p) => p.state_code !== code && !p.adopters.includes(code))
    .sort((a, b) => a.ev_rank - b.ev_rank || (b.reach || 0) - (a.reach || 0));
  return { origin, adopted, opps };
}

function savedState() {
  try { return localStorage.getItem('isp-state') || ''; } catch { return ''; }
}

function viewStates(code) {
  const sel = D.byCode.has(code) ? code : (D.byCode.has(savedState()) ? savedState() : '');
  const L = live();
  const map = cartogram(D.states, (c) => {
    const r = stateRecord(c);
    const name = stateName(c);
    return {
      n: r.origin.length + r.adopted.length,
      tip: `${name}: started ${r.origin.length}, copied ${r.adopted.length}`,
      aria: `${name}: ${r.origin.length} ideas started here, ${r.adopted.length} copied. Show details.`,
    };
  }, { selected: sel });
  const rec = D.states.filter((s) => L.some((p) => p.state_code === s.code || p.adopters.includes(s.code)));
  const matrixRows = [...L].sort((a, b) => SECTOR_ORDER.indexOf(a.sector) - SECTOR_ORDER.indexOf(b.sector) || a.name.localeCompare(b.name));
  return `
    <section class="page-head">
      <div class="wrap">
        <div class="kicker">${icon('pin', { size: 20 })}My state</div>
        <h1>What has your state done, and what could it copy?</h1>
        <p class="lede">Choose your state to see the ideas it started, the ones it copied, and the proven ideas it does not have yet.</p>
        <div class="state-pick">
          <div class="field"><label for="state-select">Choose your state or union territory</label>
            <select id="state-select">
              <option value="">Select…</option>
              ${[...D.states].sort((a, b) => a.name.localeCompare(b.name)).map((s) => `<option value="${s.code}" ${s.code === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
            </select></div>
        </div>
      </div>
    </section>
    <div class="wrap states-layout">
      <div class="map-panel">
        ${map}
        <div class="map-legend">${SEQ_LEGEND.map((l) => `<span><i style="background:${seqColor(l.n).fill}"></i>${l.label}</span>`).join('')}<span class="muted">ideas started or copied</span></div>
        <p class="small muted" style="margin:10px 0 0">Each square is one state or union territory, placed roughly where it is. It is not a boundary map. Tap a square to choose it.</p>
      </div>
      <div id="state-panel" aria-live="polite">${sel ? statePanel(sel) : '<div class="state-panel"><h2>Choose a state</h2><p>Use the list above or tap a square on the map.</p></div>'}</div>
    </div>
    <div class="wrap" style="padding-bottom:64px">
      <details class="more">
        <summary>${icon('down', { size: 20 })}See every idea against every state (${matrixRows.length} ideas × ${rec.length} states)</summary>
        <div class="table-wrap" style="margin-top:12px">
          <table class="matrix">
            <thead><tr><th>Idea</th>${rec.map((s) => `<th class="rot" title="${esc(s.name)}">${esc(s.code)}</th>`).join('')}</tr></thead>
            <tbody>${matrixRows.map((p) => `<tr><td><a href="#/policy/${esc(p.id)}">${esc(p.name)}</a></td>${rec.map((s) => {
              if (p.state_code === s.code) return `<td><span class="mk origin" role="img" aria-label="${esc(s.name)}: started here" title="${esc(s.name)}: started here"></span></td>`;
              if (p.adopters.includes(s.code)) return `<td><span class="mk adopt" role="img" aria-label="${esc(s.name)}: has a version" title="${esc(s.name)}: has a version"></span></td>`;
              return '<td></td>';
            }).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
        <div class="map-legend"><span><i class="mk origin"></i>Started here</span><span><i class="mk adopt"></i>Has a version</span><span class="muted">A blank means none in our sources, not proof the state does nothing.</span></div>
      </details>
    </div>`;
}

function statePanel(code) {
  const r = stateRecord(code);
  const name = stateName(code);
  const top = r.opps.filter((p) => p.evidence_level !== 'Mixed').slice(0, 8);
  const li = (p) => `<li><a href="#/policy/${esc(p.id)}"><span><b>${esc(p.name)}</b><small>${p.state_code === code ? `Since ${esc(p.year)}` : `From ${esc(p.state)}`} · ${esc(PROOF[p.evidence_level]?.label || '')}</small></span>${icon('right')}</a></li>`;
  return `
    <div class="state-panel">
      <h2>${esc(name)}</h2>
      <div class="score">
        <div class="indigo"><b>${r.origin.length}</b><span>ideas started here</span></div>
        <div class="gold"><b>${r.adopted.length}</b><span>ideas copied from other states</span></div>
        <div><b>${r.opps.length}</b><span>ideas proven elsewhere, not yet here</span></div>
      </div>
      ${top.length ? `<h3>Best ideas ${esc(name)} could copy next</h3>
        <p class="small muted">Strongest proof first, from our sources. ${esc(name)} may already run something similar: <a href="#/contribute">tell us</a> if so.</p>
        <ul class="opp-list">${top.map(li).join('')}</ul>
        <p style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
          <a class="btn primary small" href="#/impact?p=${top.map((p) => p.id).join(',')}">${icon('calc', { size: 18 })}Cost these for all of India</a>
          <a class="btn small" href="#/ideas?missing=${code}">See all ${r.opps.length}</a></p>` : ''}
      ${r.origin.length ? `<h3>Started in ${esc(name)}</h3><ul class="opp-list">${r.origin.map(li).join('')}</ul>` : ''}
      ${r.adopted.length ? `<h3>Copied by ${esc(name)}</h3><ul class="opp-list">${r.adopted.map(li).join('')}</ul>` : ''}
    </div>`;
}

function bindStates() {
  const svg = view().querySelector('.cartogram');
  const selEl = view().querySelector('#state-select');
  const pick = (code, scroll) => {
    if (!code || !D.byCode.has(code)) return;
    view().querySelector('#state-panel').innerHTML = statePanel(code);
    for (const g of svg.querySelectorAll('.tile-g')) g.classList.toggle('selected', g.dataset.code === code);
    selEl.value = code;
    try { localStorage.setItem('isp-state', code); } catch { /* ignore */ }
    history.replaceState(null, '', `#/states/${code}`);
    document.title = `${stateName(code)} · My state · India States Playbook`;
    if (scroll && window.innerWidth < 980) view().querySelector('#state-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  svg.addEventListener('click', (e) => pick(e.target.closest('.tile-g')?.dataset.code, true));
  svg.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e.target.closest('.tile-g')?.dataset.code, true); }
  });
  selEl.addEventListener('change', () => pick(selEl.value, true));
}

/* ---------- Done before ---------- */

function viewPrecedents(params) {
  const P = [...D.precedents].sort((a, b) => a.state_year - b.state_year);
  if (!P.length) return '<div class="wrap prose"><p>No precedents loaded.</p></div>';
  const lags = P.map((d) => d.national_year - d.state_year);
  const fastest = P.reduce((m, d) => (d.national_year - d.state_year < m.national_year - m.state_year ? d : m), P[0]);
  const slowest = P.reduce((m, d) => (d.national_year - d.state_year > m.national_year - m.state_year ? d : m), P[0]);
  const LINK = { documented: 'Link well documented', reported: 'Link reported', 'pioneer-only': 'An early pioneer; a direct link is not proven' };
  setTimeout(() => {
    const f = params.get('focus');
    const el = f && document.getElementById(`prec-${f}`);
    if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); }
  }, 0);
  return `
    <section class="page-head">
      <div class="wrap">
        <div class="kicker">${icon('history', { size: 20 })}Done before</div>
        <h1>States have shown India the way before</h1>
        <p class="lede">Some of India’s biggest all-India schemes began as one state’s experiment. Each line runs from the year a state started to the year all of India got a version.</p>
      </div>
    </section>
    <div class="wrap" style="padding-block:28px 64px">
      <div class="stats">
        <div class="stat"><b>${P.length}</b><span>cases we documented</span></div>
        <div class="stat"><b>${median(lags)} years</b><span>typical wait for the rest of India</span></div>
        <div class="stat"><b>${fastest.national_year - fastest.state_year} years</b><span>fastest: ${esc(fastest.state_scheme)}</span></div>
        <div class="stat"><b>${slowest.national_year - slowest.state_year} years</b><span>slowest: ${esc(slowest.state_scheme)}</span></div>
      </div>
      <div class="chart">${dumbbellChart(P)}</div>
      <div class="prec-list" style="margin-top:28px">${P.map((d) => `
        <article class="prec" id="prec-${esc(d.id)}">
          <div class="muted small" style="font-weight:700">${icon('pin', { size: 16 })} ${esc(d.state)}${d.link_strength ? ` · ${esc(LINK[d.link_strength] || d.link_strength)}` : ''}</div>
          <div class="route">
            <div><small>${esc(d.state_year)}</small><b>${esc(d.state_scheme)}</b></div>
            <span aria-hidden="true">${icon('right')}</span>
            <div><small>${esc(d.national_year)}</small><b>${esc(d.national_scheme)}</b></div>
          </div>
          <div class="lag">${d.national_year - d.state_year} years later</div>
          <p>${esc(d.story)}</p>
          ${d.national_scale ? `<p><strong>Today:</strong> ${esc(d.national_scale)}</p>` : ''}
          <div class="small">${(d.sources || []).map((s, i) => (safeUrl(s.url) ? `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(s.publisher || `Source ${i + 1}`)}</a>` : '')).filter(Boolean).join(' · ')}</div>
        </article>`).join('')}</div>
    </div>`;
}

/* ---------- How we check / Help improve ---------- */

function viewMethod() {
  const m = D.meta;
  return `
    <section class="page-head">
      <div class="wrap">
        <div class="kicker">${icon('check', { size: 20 })}How we check</div>
        <h1>How this playbook is put together</h1>
        <p class="lede">The rules we follow, so you can judge every number yourself.</p>
      </div>
    </section>
    <div class="wrap prose">
      <h2>What gets in</h2>
      <ul>
        <li>A policy designed and run by one state (or a city in it) with results that can be measured.</li>
        <li>All of India has not adopted it, or has adopted only part of it, or a weaker version.</li>
        <li>Every result links to a source. Official data and published studies come first. News reports are used for official figures quoted in them, and are labelled.</li>
        <li>We also list well-known policies that failed or caused harm, marked <em>Lesson</em>. Knowing what not to copy matters as much.</li>
      </ul>

      <h2>The proof meter</h2>
      <div class="grade-list">${Object.keys(PROOF).map((k) => `<div><span>${proof(k)}</span><span>${esc(PROOF[k].long)}</span></div>`).join('')}</div>
      <p>The meter shows how strong the evidence is, not how important the idea is. An idea with “Some proof” can still be worth copying, but it should be copied with a proper evaluation built in.</p>
      <p>Results marked <em>Not independently checked</em> could not be confirmed on the linked page itself (for example a paywalled paper quoted by a reliable outlet). Treat them as leads.</p>

      <h2>“If all of India did this”</h2>
      <p>For each idea we estimate, from public data: who would benefit across India and how many (the <em>reach</em>); the yearly cost
      (reach × cost per person, at the first state’s cost, updated to recent prices where stated); and an expected result
      (reach × how common the problem is × the effect measured in the first state). The working is printed on each idea’s page.</p>
      <p>We then assume other states get <strong>half</strong> the result the first state got. You can change this in the impact
      calculator. Programmes rarely work as well when copied by a different government in a different place: the first states are often
      the best suited, and pilots get extra attention. Halving the effect is a simple, open hedge, not a precise forecast.</p>
      <p>What the estimates leave out: money states already spend on their own versions (our costs are totals, not extra costs),
      set-up costs, and knock-on effects across the economy. Results in different units are never added together. People reached are
      added across ideas, so one person can be counted more than once.</p>

      <h2>The state map</h2>
      <p>“Copied by” lists states our sources show running a version of an idea. A blank does not prove a state does nothing; it means we
      have no source for it yet. The map gives every state and union territory one equal square, placed roughly where it lies. It is not a
      boundary map.</p>

      <h2>How the research was done</h2>
      <p>This edition (${esc(m.updated || '')}) was compiled with AI-assisted research across government reports and datasets, published
      studies, independent evaluations and news reports. A second, independent pass re-checked the figures against their sources; numbers it
      could not confirm are flagged or removed. It is a starting point for public checking, not the last word. Please check the sources
      and send corrections.</p>

      <h2>Limits</h2>
      <ul>
        <li>Most state policies are never properly evaluated. That says more about evaluation in India than about the policies.</li>
        <li>Before-and-after numbers can mistake an all-India trend for one state’s success. We say when there is no comparison group.</li>
        <li>Costs and populations change every year. Each figure states its year.</li>
        <li>We include schemes from governments of every party and judge them only on evidence.</li>
      </ul>

      <h2>How to cite</h2>
      <pre><code>India States Playbook (${esc((m.updated || '').slice(0, 4))}). Open catalogue of replicable state policies in India, version ${esc(m.version || '')}. Data under CC BY 4.0.</code></pre>
    </div>`;
}

function viewContribute() {
  const repo = REPO_URL ? `<a href="${esc(REPO_URL)}" target="_blank" rel="noopener">${esc(REPO_URL.replace(/^https:\/\//, ''))}</a>` : 'the project’s GitHub repository';
  return `
    <section class="page-head">
      <div class="wrap">
        <div class="kicker">${icon('heart', { size: 20 })}Help improve</div>
        <h1>This playbook belongs to everyone</h1>
        <p class="lede">The code is free to use (MIT licence) and so is the data (CC BY 4.0). Use it, copy it, build on it, and help make it better.</p>
      </div>
    </section>
    <div class="wrap prose">
      <h2>Spotted a mistake?</h2>
      <p>Open an issue on ${repo} using the “Data correction” form. Say which idea and which number, what it should be, and link to the source. Corrections backed by an official source are fixed first.</p>

      <h2>Know a policy that should be here?</h2>
      <ol>
        <li>Check it fits: started by one state, results that can be measured, not (fully) all-India.</li>
        <li>Add an entry to <code>data/policies.json</code> following <code>data/schema/policy.schema.json</code>. Copying an existing entry is the easiest way.</li>
        <li>Every result needs a source, and every source needs a working link.</li>
        <li>Run <code>node scripts/validate.mjs</code>. It checks the entry for mistakes.</li>
        <li>Open a pull request. A maintainer checks the sources before adding it.</li>
      </ol>

      <h2>Run it on your computer</h2>
      <pre><code>git clone &lt;repo-url&gt;
cd states-playbook
node scripts/serve.mjs        # open http://localhost:8080
node scripts/validate.mjs     # check the data</code></pre>
      <p>No build step and nothing to install: plain HTML, CSS and JavaScript. It runs on Vercel, Netlify or GitHub Pages as static files.</p>

      <h2>Most wanted</h2>
      <ul>
        <li>Translations into Hindi and other Indian languages. The typefaces already support Devanagari.</li>
        <li>District-level data and state budget figures for each idea.</li>
        <li>New evaluations as they come out, and ideas from states with few entries so far, especially the North-East.</li>
        <li>Notes from officials who ran a policy: what the paperwork does not say.</li>
      </ul>

      <h2>Ground rules</h2>
      <p>Evidence over opinion, every party judged by the same standard, no personal attacks. See <code>CODE_OF_CONDUCT.md</code>.</p>
    </div>`;
}

function viewNotFound() {
  return '<div class="wrap prose"><h1>Page not found</h1><p>That page does not exist. <a href="#/ideas">See all ideas</a> or <a href="#/">go home</a>.</p></div>';
}

/* ---------- CSV ---------- */

function policiesCsv(list = D.policies) {
  const rows = [['id', 'name', 'official_name', 'origin_state', 'year', 'sector', 'lesson', 'evidence_level', 'national_status', 'headline_metric', 'headline_value',
    'reach', 'reach_unit', 'annual_cost_inr_crore', 'expected_outcome_full_effect', 'outcome_unit', 'copied_by', 'source_urls']];
  for (const p of list) {
    const r = headlineResult(p) || {};
    const i = p.impact || {};
    rows.push([p.id, p.name, p.official_name || '', p.state, p.year, p.sector, p.lesson ? 'yes' : 'no', p.evidence_level, p.national_status || '', r.metric || '', r.value || '',
      i.reach ?? '', i.reach_unit ?? '', i.annual_cost_cr ?? '', i.outcome_value ?? '', i.outcome_unit ?? '',
      (p.replicated_in || []).map((x) => x.state).join('; '), p.sources.map((s) => s.url).join(' ')]);
  }
  return toCsv(rows);
}

/* ---------- router ---------- */

const TITLES = {
  '': 'India States Playbook: good ideas from one state, for every state',
  ideas: 'All ideas · India States Playbook',
  impact: 'Impact calculator · India States Playbook',
  states: 'My state · India States Playbook',
  precedents: 'Done before · India States Playbook',
  method: 'How we check · India States Playbook',
  contribute: 'Help improve · India States Playbook',
};

let lastRoute = null;
function route() {
  const { parts, params } = parseHash(location.hash);
  let [r = '', arg = ''] = parts;
  if (r === 'playbook') r = 'ideas';
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  const v = view();
  const fresh = v.cloneNode(false); // drops listeners from the previous view
  fresh.className = '';
  v.replaceWith(fresh);
  document.title = TITLES[r] || TITLES[''];
  let html;
  switch (r) {
    case '': html = viewHome(); break;
    case 'ideas': html = viewIdeas(params); break;
    case 'policy': html = viewPolicy(arg); break;
    case 'impact': html = viewImpact(params); break;
    case 'states': html = viewStates(arg); break;
    case 'precedents': html = viewPrecedents(params); break;
    case 'method': html = viewMethod(); break;
    case 'contribute': html = viewContribute(); break;
    default: html = viewNotFound();
  }
  fresh.innerHTML = html;
  if (r === '') bindHome();
  if (r === 'ideas') bindIdeas();
  if (r === 'policy') bindPolicy(arg);
  if (r === 'impact') bindImpact();
  if (r === 'states') bindStates();
  const navKey = r === 'policy' ? 'ideas' : r;
  for (const a of document.querySelectorAll('[data-nav]')) {
    if (a.dataset.nav === navKey) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  closeMenu();
  const key = `${r}/${arg}`;
  if (lastRoute !== null && key !== lastRoute) {
    window.scrollTo(0, 0);
    document.getElementById('main').focus({ preventScroll: true });
  }
  lastRoute = key;
}

function closeMenu() {
  document.querySelector('.site-nav')?.classList.remove('open');
  document.querySelector('.more-btn')?.setAttribute('aria-expanded', 'false');
}

function initChrome() {
  const btn = document.querySelector('.more-btn');
  const nav = document.querySelector('.site-nav');
  btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  const sizeBtns = document.querySelectorAll('.textsize button');
  const setSize = (s) => {
    if (s === '2') document.documentElement.removeAttribute('data-size');
    else document.documentElement.setAttribute('data-size', s);
    for (const b of sizeBtns) b.setAttribute('aria-pressed', String(b.dataset.size === s));
    try { localStorage.setItem('isp-size', s); } catch { /* ignore */ }
  };
  setSize(document.documentElement.getAttribute('data-size') || '2');
  for (const b of sizeBtns) b.addEventListener('click', () => setSize(b.dataset.size));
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
    view().innerHTML = `<div class="wrap prose"><h1>Could not load the data</h1><p>${esc(err.message)}</p>
      <p>If you opened index.html straight from your computer, browsers block the data files. Run <code>node scripts/serve.mjs</code> and open http://localhost:8080.</p></div>`;
    return;
  }
  window.addEventListener('hashchange', route);
  route();
}

main();

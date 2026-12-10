// India States Playbook: a static, dependency-free single-page app.
// Routes: #/  #/ideas  #/policy/<id>  #/impact  #/leaders  #/states[/<code>]  #/precedents  #/method  #/contribute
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

/* Budget strain: how much NEW money all of India would need each year, after funds that already exist. */
const STRAIN = {
  'pays-for-itself': { n: 0, short: 'Pays for itself', label: 'Pays for itself', long: 'Measured savings or new income cover the cost within about five years.' },
  light: { n: 1, short: 'Light', label: 'Light on the budget', long: 'Under ₹5,000 crore a year of new money for all of India (about ₹35 a person), or mostly paid from a fund that already exists.' },
  moderate: { n: 2, short: 'Moderate', label: 'Moderate cost', long: '₹5,000 to ₹25,000 crore a year of new money for all of India.' },
  heavy: { n: 3, short: 'Heavy', label: 'Heavy on the budget', long: 'More than ₹25,000 crore a year of new money for all of India. It needs a firm source of money every year.' },
};
const STRAIN_ORDER = Object.keys(STRAIN);
const SEEN = {
  high: { n: 3, label: 'Seen every day or month', long: 'People use or see it often, and link it to the government.' },
  medium: { n: 2, label: 'Noticed now and then', long: 'People notice it a few times a year, or once (a bicycle, a certificate, exam results).' },
  low: { n: 1, label: 'Works in the background', long: 'Good policy that few people see. Leaders get credit only if they explain it, for example with a public dashboard.' },
};
const VOTE_EV = {
  strong: { label: 'Strong evidence', long: 'A careful study of election results.' },
  suggestive: { label: 'Suggestive', long: 'Survey data show a link, but do not prove the policy caused it.' },
  mixed: { label: 'Mixed', long: 'The evidence points both ways.' },
  commentary: { label: 'Commentary only', long: 'Journalists or politicians say so, without data.' },
};
const EV_RANK = { strong: 0, suggestive: 1, mixed: 2, commentary: 3 };
const ROUTE_NAMES = {
  'central-scheme': 'An existing central scheme', 'finance-commission': 'Finance Commission grants', 'disaster-funds': 'Disaster funds',
  dmf: 'District Mineral Foundation', csr: 'Company CSR funds', 'welfare-cess': 'Construction workers’ welfare cess',
  campa: 'Forest compensation fund (CAMPA)', 'nirbhaya-fund': 'Nirbhaya Fund', 'capex-loans': '50-year interest-free loans',
  'own-revenue': 'New income it raises', 'user-fees': 'Small user fees', savings: 'Money it saves elsewhere',
  reallocation: 'Money moved from a weaker scheme', 'bonds-ppp': 'Bonds or private partners', 'external-aid': 'Development bank loans',
  'carbon-finance': 'Carbon credits', 'mla-funds': 'MP and MLA local funds', 'state-budget': 'New money from the state budget',
};
const GROUPS = {
  women: 'Women', mothers: 'Mothers', girls: 'Girls', students: 'Students', parents: 'Parents', farmers: 'Farmers',
  'rural-poor': 'Poor families in villages', 'urban-poor': 'Poor families in cities', workers: 'Workers', seniors: 'Older people',
  youth: 'Young people', commuters: 'People who travel daily', patients: 'Patients and their families', 'city-residents': 'City residents',
  tribal: 'Tribal communities', coastal: 'People on the coast', businesses: 'Businesses', everyone: 'Everyone',
};

const D = { policies: [], precedents: [], context: {}, states: [], leaders: {}, byId: new Map(), byCode: new Map(), meta: {} };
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
  const [pol, prec, ctx, st, lead] = await Promise.all([
    loadJson('data/policies.json'),
    loadJson('data/precedents.json'),
    loadJson('data/context.json'),
    loadJson('data/states.json'),
    loadJson('data/leaders.json').catch(() => ({})),
  ]);
  D.meta = pol.meta || {};
  D.leaders = lead || {};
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
    q.strain_n = STRAIN[q.funding?.strain]?.n ?? 9;
    q.months = Number.isFinite(q.politics?.visible_months) ? q.politics.visible_months : null;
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

/* ---------- money and politics helpers ---------- */

function strainChip(p) {
  const key = p.funding?.strain;
  const s = STRAIN[key];
  if (!s) return '';
  const mark = key === 'pays-for-itself' ? icon('check', { size: 16 })
    : `<span class="sbars" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= s.n ? 'on' : ''}"></i>`).join('')}</span>`;
  return `<span class="strain" data-strain="${esc(key)}" data-tip="${esc(s.long)}" tabindex="0">${mark}${esc(s.label)}</span>`;
}
/** "within 3 months", "within a year", "after about 3 years" */
function feltLabel(m) {
  if (!Number.isFinite(m)) return '';
  if (m <= 1) return 'Within a month';
  if (m < 12) return `Within ${m} months`;
  if (m === 12) return 'Within a year';
  if (m < 24) return `Within ${m} months`;
  return `After about ${Math.round(m / 12)} years`;
}
function feltChip(p) {
  if (p.months == null || p.months > 12 || p.lesson) return '';
  return `<span class="chip quick" data-tip="How soon most people who benefit notice it">${icon('bolt', { size: 16 })}Felt ${feltLabel(p.months).toLowerCase()}</span>`;
}
const isEasy = (p) => !p.lesson && (p.evidence_level === 'A' || p.evidence_level === 'B')
  && (p.funding?.strain === 'pays-for-itself' || p.funding?.strain === 'light') && p.months != null && p.months <= 12;
const easySort = (a, b) => a.strain_n - b.strain_n || a.ev_rank - b.ev_rank || (a.months ?? 99) - (b.months ?? 99) || (b.reach || 0) - (a.reach || 0);
function easyWins() { return live().filter(isEasy).sort(easySort); }
const routeInfo = (id) => (D.leaders.routes || []).find((r) => r.id === id) || null;
const routeName = (id) => routeInfo(id)?.name || ROUTE_NAMES[id] || id;
const groupLabel = (g) => GROUPS[g] || D.leaders.voter_groups?.[g]?.label || g;
const cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
function groupSize(g) {
  const v = D.leaders.voter_groups?.[g];
  return v?.size && v?.size_text ? `<small>${esc(cap(v.size_text))}</small>` : '';
}
function seenMeter(key) {
  const s = SEEN[key];
  if (!s) return '';
  return `<span class="proof seen" data-tip="${esc(s.long)}" tabindex="0"><span class="dots" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= s.n ? 'on' : ''}"></i>`).join('')}</span>${esc(s.label)}</span>`;
}
const firstSentence = (t) => String(t || '').split(/(?<=\.)\s/)[0];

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
        ${p.lesson ? '<span class="chip red">Lesson: what went wrong</span>' : `${strainChip(p)}${feltChip(p)}${p.funding ? '' : natChip(p)}`}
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
      ? `<b>${plural(p.adopters.length, 'other state', 'other states')}</b> ${p.adopters.length === 1 ? 'has its' : 'have their'} own version. <b>${others}</b> have none on record.`
      : '<b>No other state</b> has a version on record.'}${p.national_status === 'none' ? ' There is no all-India scheme.' : ''}</p>
    <div class="actions">
      <a class="btn primary" href="#/policy/${esc(p.id)}">Read the full story ${icon('right', { size: 20 })}</a>
      ${proof(p.evidence_level)}${strainChip(p)}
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
  const easy = easyWins();

  return `
    <section class="band indigo hero">
      <div class="wrap">
        <div class="kicker">${icon('sparkle', { size: 20 })}Open source · every number has a source</div>
        <h1>Good ideas from one state can help every Indian.</h1>
        <p class="lede">${L.length} policies that worked in one Indian state, with the proof, what they would do for all of India,
        how to pay for them and the steps to copy them. Where the proof is weak, or a policy failed, we say so.</p>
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
          <a class="btn ghost-light" href="#/leaders">${icon('podium')}For leaders: easy wins</a>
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

    ${easy.length >= 3 ? `
    <section class="band tint">
      <div class="wrap">
        <div class="section-head">
          <div><div class="kicker">${icon('bolt', { size: 20 })}Easy wins</div><h2>Proven, light on the budget, and people notice within a year</h2></div>
          <p>Ideas with strong or good proof that need little new money and that people feel quickly. The best place for any state to start.</p>
        </div>
        <div class="grid">${easy.slice(0, 6).map(card).join('')}</div>
        <p style="margin-top:22px;display:flex;gap:10px;flex-wrap:wrap">
          <a class="btn primary" href="#/ideas?pick=easy">See all ${plural(easy.length, 'easy win', 'easy wins')} ${icon('right', { size: 20 })}</a>
          <a class="btn" href="#/leaders">${icon('podium', { size: 20 })}For leaders: paying for it, and what voters reward</a></p>
      </div>
    </section>` : `
    <section class="band tint">
      <div class="wrap">
        <div class="section-head">
          <div><div class="kicker">${icon('check', { size: 20 })}Strongest proof</div><h2>Proven in one state. Not yet in all.</h2></div>
          <p>These ideas have the best evidence: careful studies or proper evaluations, not just claims.</p>
        </div>
        <div class="grid">${strong.map(card).join('')}</div>
        <p style="margin-top:22px"><a class="btn primary" href="#/ideas">See all ${L.length} ideas ${icon('right', { size: 20 })}</a></p>
      </div>
    </section>`}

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
  const strain = params.get('strain') || '';
  const via = params.get('route') || '';
  const pick = params.get('pick') || '';
  const showLessons = params.get('lessons') === '1';
  const sort = params.get('sort') || 'proof';
  let list = D.policies.filter((p) => (showLessons ? true : !p.lesson));
  if (topic) list = list.filter((p) => p.sector === topic);
  if (state) list = list.filter((p) => p.state_code === state);
  if (mine) list = list.filter((p) => !p.lesson && p.state_code !== mine && !p.adopters.includes(mine));
  if (ev) list = list.filter((p) => p.evidence_level === ev);
  if (nat) list = list.filter((p) => p.national_status === nat);
  if (cost && COST_BANDS[cost]) list = list.filter((p) => COST_BANDS[cost].test(p.cost_cr));
  if (strain) list = list.filter((p) => p.funding?.strain === strain);
  if (via) list = list.filter((p) => (p.funding?.routes || []).some((r) => r.route === via));
  if (pick && PICKS[pick]) list = list.filter(PICKS[pick].test);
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
    budget: (a, b) => a.strain_n - b.strain_n || a.ev_rank - b.ev_rank,
    quick: (a, b) => (a.months ?? 99) - (b.months ?? 99) || a.ev_rank - b.ev_rank,
    newest: (a, b) => b.year - a.year,
    oldest: (a, b) => a.year - b.year,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  list.sort(by[sort] || by.proof);
  return list;
}

const PICKS = {
  easy: { label: 'Easy wins', tip: 'Strong or good proof, light on the budget, and people notice within a year', test: isEasy },
  pays: { label: 'Pays for itself', tip: STRAIN['pays-for-itself'].long, test: (p) => p.funding?.strain === 'pays-for-itself' },
  light: { label: 'Light on the budget', tip: 'Pays for itself, or needs under ₹5,000 crore a year of new money for all of India', test: (p) => p.strain_n <= 1 },
  quick: { label: 'Felt within a year', tip: 'Most people who benefit notice it within 12 months', test: (p) => p.months != null && p.months <= 12 },
};
const ADV = ['state', 'missing', 'proof', 'nat', 'cost', 'strain', 'route', 'sort', 'lessons'];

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
  const pick = params.get('pick') || '';
  const L = live();
  const advOpen = ADV.some((k) => params.get(k));
  const hasMoney = L.some((p) => p.funding);
  const routesUsed = uniq(L.flatMap((p) => (p.funding?.routes || []).map((r) => r.route))).sort((a, b) => routeName(a).localeCompare(routeName(b)));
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
          ${hasMoney ? `<div class="chips-row picks" role="group" aria-label="Show only">
            <button type="button" class="chip-btn" data-pick="" aria-pressed="${!pick}">Everything</button>
            ${Object.entries(PICKS).map(([k, v]) => {
              const n = L.filter(v.test).length;
              return n ? `<button type="button" class="chip-btn ${k === 'easy' ? 'easy' : ''}" data-pick="${k}" aria-pressed="${pick === k}" data-tip="${esc(v.tip)}">${icon(k === 'easy' || k === 'quick' ? 'bolt' : 'wallet', { size: 18 })}${esc(v.label)} <span class="n">${n}</span></button>` : '';
            }).join('')}
          </div>` : ''}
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
              ${hasMoney ? sel('strain', STRAIN_ORDER.map((k) => [k, STRAIN[k].label]), 'Strain on the budget') : ''}
              ${routesUsed.length ? sel('route', routesUsed.map((r) => [r, routeName(r)]), 'Can be paid for by') : ''}
              ${sel('sort', [['proof', 'Strongest proof first'], ...(hasMoney ? [['budget', 'Easiest on the budget'], ['quick', 'Quickest to notice']] : []), ['reach', 'Most people helped'], ['cost', 'Cheapest first'], ['newest', 'Newest first'], ['oldest', 'Oldest first'], ['name', 'A to Z']], 'Order', '')}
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
  let pick = parseHash(location.hash).params.get('pick') || '';
  const render = () => {
    const params = new URLSearchParams();
    const q = form.elements.q.value.trim();
    if (q) params.set('q', q);
    if (topic) params.set('topic', topic);
    if (pick) params.set('pick', pick);
    for (const el of form.querySelectorAll('select, input[type=checkbox]')) {
      if (el.type === 'checkbox') { if (el.checked) params.set(el.name, '1'); } else if (el.value) params.set(el.name, el.value);
    }
    if (params.get('sort') === 'proof') params.delete('sort');
    setQuery('ideas', params);
    for (const b of form.querySelectorAll('[data-topic]')) b.setAttribute('aria-pressed', String(b.dataset.topic === topic));
    for (const b of form.querySelectorAll('[data-pick]')) b.setAttribute('aria-pressed', String(b.dataset.pick === pick));
    const list = filterPolicies(params);
    const mine = params.get('missing');
    view().querySelector('#results').innerHTML = list.length ? list.map(card).join('')
      : '<div class="empty">No ideas match. <button class="btn small" type="button" data-action="reset">Clear the filters</button></div>';
    view().querySelector('#count').textContent = `${plural(list.length, pick === 'easy' ? 'easy win' : 'idea', pick === 'easy' ? 'easy wins' : 'ideas')}${mine ? ` not yet recorded in ${stateName(mine)}` : ''}`;
    return list;
  };
  let t;
  form.addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(render, e.target.type === 'search' ? 160 : 0); });
  view().addEventListener('click', (e) => {
    const tb = e.target.closest('[data-topic]');
    if (tb) { topic = tb.dataset.topic; render(); return; }
    const pb = e.target.closest('[data-pick]');
    if (pb) { pick = pb.dataset.pick; render(); return; }
    const a = e.target.closest('[data-action]');
    if (!a) return;
    if (a.dataset.action === 'reset') {
      topic = '';
      pick = '';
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
    const st = STRAIN[p.funding?.strain];
    if (st) rows.push(['wallet', 'Will it strain the budget?', `<b>${esc(st.label)}.</b> ${esc(firstSentence(p.funding.strain_why))}`]);
    if (p.politics?.visible_in) rows.push(['bolt', 'When will people notice?', `${p.months != null ? `<b>${esc(feltLabel(p.months))}.</b> ` : ''}${esc(p.politics.visible_in)}`]);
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

const sectionHead = (ic, text, id = '') => `<h2${id ? ` id="${id}"` : ''}><span class="bubble">${icon(ic, { size: 24 })}</span>${text}</h2>`;

function benefitsSection(p) {
  const b = p.benefits;
  if (!b || !((b.short_term || []).length || (b.long_term || []).length)) return '';
  const item = (x) => `
    <li><span class="when">${esc(x.when || '')}</span>
      <span class="txt">${esc(x.text)}${x.basis === 'measured'
        ? ` <span class="basis measured" data-tip="Measured in ${esc(p.state)} or in a study">Measured</span>${srcRef(p, x.source)}`
        : ' <span class="basis" data-tip="Expected from the evidence, but not measured yet">Expected</span>'}</span></li>`;
  return `<section>${sectionHead('clock', p.lesson ? 'What it did, soon and later' : 'What it does soon, and later')}
    <div class="timeline">
      <div class="tl now"><h3>${icon('bolt', { size: 22 })}Soon <small>within 2 years</small></h3><ul>${(b.short_term || []).map(item).join('')}</ul></div>
      <div class="tl later"><h3>${icon('seed', { size: 22 })}Later <small>5 to 20 years</small></h3><ul>${(b.long_term || []).map(item).join('')}</ul></div>
    </div></section>`;
}

function moneySection(p) {
  const f = p.funding;
  if (!f || !STRAIN[f.strain]) return '';
  const fiscal = D.context.fiscal || {};
  const nm = Number.isFinite(f.new_money_cr) ? f.new_money_cr : null;
  const perHead = nm != null && nm > 0 && fiscal.population ? (nm * 1e7) / fiscal.population : null;
  const pct = nm != null && nm > 0 && fiscal.gg_exp_cr ? (nm / fiscal.gg_exp_cr) * 100 : null;
  const scale = `<div class="gauge" role="img" aria-label="Strain on the budget: ${esc(STRAIN[f.strain].label)}">${STRAIN_ORDER.map((k) => `<span class="seg" data-k="${k}" ${k === f.strain ? 'aria-current="true"' : ''}>${esc(STRAIN[k].short)}</span>`).join('')}</div>`;
  return `<section>${sectionHead('wallet', 'Paying for it')}
    <div class="money" data-strain="${esc(f.strain)}">
      <div class="money-top">
        <div><p class="kicker-sm">Strain on the budget</p><p class="verdict">${esc(STRAIN[f.strain].label)}</p>${scale}</div>
        <div class="nums">
          <div><b>${nm == null ? '?' : nm < 0 ? `saves ${fmtCrore(-nm)}` : fmtCrore(nm)}</b><span>${nm == null ? 'new money not worked out' : nm < 0 ? 'a year for all of India, after paying for itself' : 'new money a year for all of India, after existing funds'}</span></div>
          ${perHead != null ? `<div><b>${fmtRupees(perHead)}</b><span>per Indian a year</span></div>` : ''}
          ${pct != null ? `<div><b>${fmtPct(pct, 2)}</b><span>of what all governments spend</span></div>` : ''}
        </div>
      </div>
      ${f.strain_why ? `<p class="why">${esc(f.strain_why)}</p>` : ''}
      ${f.new_money_note ? `<details class="how"><summary>${icon('down', { size: 20 })}How we worked this out</summary><p>${esc(f.new_money_note)}</p>
        <p class="small muted">${esc(STRAIN[f.strain].long)} The full scale is explained in <a href="#/method">How we check</a>.</p></details>` : ''}
    </div>
    ${(f.routes || []).length ? `<h3 class="sub-h">Where the money can come from</h3>
    <ol class="routes">${f.routes.map((r) => `
      <li><span class="route-name">${esc(routeName(r.route))}${r.scheme ? `<b>${esc(r.scheme)}</b>` : ''}</span>
        <span class="route-how">${esc(r.how || '')}${srcRef(p, r.source)}</span></li>`).join('')}</ol>
    <p class="small muted"><a href="#/leaders?s=money">See every source of money, its size and its rules</a>.</p>` : ''}
    ${f.pays_back?.text ? `<div class="callout good">${icon('check', { size: 22 })}<p><strong>It pays back.</strong> ${esc(f.pays_back.text)}${srcRef(p, f.pays_back.source)}</p></div>` : ''}
    ${f.start_small ? `<div class="callout">${icon('seed', { size: 22 })}<p><strong>Start small, without strain.</strong> ${esc(f.start_small)}</p></div>` : ''}
  </section>`;
}

function politicsSection(p) {
  const po = p.politics;
  if (!po) return '';
  const all = po.evidence || [];
  const ev = all.map((e, i) => ({ ...e, i })).filter((e) => e.kind !== 'opinion')
    .sort((a, b) => (EV_RANK[a.strength] ?? 9) - (EV_RANK[b.strength] ?? 9) || a.i - b.i);
  const evItem = (e) => `<li><span class="ev-badge" data-s="${esc(e.strength)}" data-tip="${esc(VOTE_EV[e.strength]?.long || '')}" tabindex="0">${esc(VOTE_EV[e.strength]?.label || e.strength)}</span>
        <span>${e.election ? `<b>${esc(e.election)}.</b> ` : ''}${esc(e.text)}${srcRef(p, e.source)}</span></li>`;
  const SHOW = 4;
  const rated = all.filter((e) => e.kind === 'opinion');
  return `<section>${sectionHead('vote', p.lesson ? 'The political side' : 'Why a leader would back it')}
    ${po.pitch && !p.lesson ? `<blockquote class="pitch"><p>${esc(po.pitch)}</p><cite>The promise, in people’s own words</cite></blockquote>` : ''}
    <div class="two-col">
      ${(po.who || []).length ? `<div class="panel"><h3>${icon('people', { size: 22 })}Who feels it</h3>
        <ul class="groups">${po.who.map((g) => `<li><b>${esc(groupLabel(g.group))}</b>${groupSize(g.group)}<span>${esc(g.why || '')}</span></li>`).join('')}</ul></div>` : ''}
      <div class="panel"><h3>${icon('bolt', { size: 22 })}When people notice</h3>
        ${p.months != null ? `<p class="when-big">${esc(feltLabel(p.months))}</p>` : ''}
        ${po.visible_in ? `<p>${esc(po.visible_in)}</p>` : ''}
        ${seenMeter(po.visibility)}</div>
    </div>
    <h3 class="sub-h">Has it won votes before?</h3>
    ${ev.length ? `${po.causal_study ? '' : '<p>No careful study has yet measured whether this idea itself won votes. Here is what surveys and election results show, strongest first.</p>'}
      <ul class="ev-list">${ev.slice(0, SHOW).map(evItem).join('')}</ul>
      ${ev.length > SHOW ? `<details class="more-ev"><summary>Show ${ev.length - SHOW} more</summary><ul class="ev-list">${ev.slice(SHOW).map(evItem).join('')}</ul></details>` : ''}`
      : '<p class="muted">We found no study or survey linking this idea to election results. Few policies are ever studied this way, so this does not mean it does not help.</p>'}
    ${rated.length ? `<h3 class="sub-h">How people rated it</h3>
      <ul class="ev-list">${rated.map((e) => `<li><span class="ev-badge" data-s="opinion" data-tip="What people told researchers. It shows how they felt about it, not how they voted." tabindex="0">Survey</span>
        <span>${esc(e.text)}${srcRef(p, e.source)}</span></li>`).join('')}</ul>` : ''}
    ${po.watch_out ? `<div class="callout warn">${icon('alert', { size: 22 })}<p><strong>Watch out.</strong> ${esc(po.watch_out)}</p></div>` : ''}
    <p class="small muted">Elections turn on many things, and no policy guarantees votes. <a href="#/leaders?s=votes">What the evidence says about policies and votes</a>.</p>
  </section>`;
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

        ${benefitsSection(p)}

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

        ${moneySection(p)}
        ${politicsSection(p)}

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
        ${p.lesson ? `${moneySection(p)}${politicsSection(p)}` : ''}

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
            ${!p.lesson && STRAIN[p.funding?.strain] ? `<dt>Budget</dt><dd>${esc(STRAIN[p.funding.strain].label)}</dd>` : ''}
            ${!p.lesson && p.months != null ? `<dt>People notice</dt><dd>${esc(feltLabel(p.months))}</dd>` : ''}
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
  { key: 'easy', label: 'Easy wins', pick: isEasy },
  { key: 'strong', label: 'Strongest proof', pick: (p) => p.evidence_level === 'A' || p.evidence_level === 'B' },
  { key: 'light', label: 'Light on the budget', pick: (p) => p.strain_n <= 1 },
  { key: 'women', label: 'Women and girls', pick: (p) => p.sector === 'Women & Safety' || /\b(girls?|women|woman|maternal|mothers?|widows?)\b/i.test(`${p.name} ${p.short}`) },
  { key: 'health', label: 'Health and food', pick: (p) => p.sector === 'Health' || p.sector === 'Nutrition & Food' },
  { key: 'savers', label: 'Saves money', pick: (p) => (p.cost_cr != null && p.cost_cr < 0) || p.funding?.strain === 'pays-for-itself' },
  { key: 'all', label: 'Everything', pick: () => true },
];

function viewImpact(params) {
  const L = live();
  const fromUrl = (params.get('p') || '').split(',').filter((id) => D.byId.has(id));
  const saved = (readPack() || []).filter((id) => D.byId.has(id));
  const firstPreset = PRESETS.find((k) => L.filter(k.pick).length >= 3) || PRESETS[1];
  const initial = fromUrl.length ? fromUrl : saved.length ? saved : L.filter(firstPreset.pick).map((p) => p.id);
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
                <span><span class="name">${esc(p.name)}</span><span class="sub">${esc(p.state)} · ${esc(PROOF[p.evidence_level]?.label || '')}${STRAIN[p.funding?.strain] ? ` · ${esc(STRAIN[p.funding.strain].label)}` : ''}</span></span>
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
    const reach = sel.reduce((s, p) => s + (p.impact?.reach || 0), 0);
    const notCosted = sel.length - costed.length;
    const nSaving = costed.filter((p) => p.cost_cr < 0).length;
    // Savings are estimates with their own caveats, so they are shown beside the cost, never netted into it.
    const pctExp = fiscal.gg_exp_cr ? (gross / fiscal.gg_exp_cr) * 100 : null;
    const pctGdp = fiscal.gdp_cr ? (gross / fiscal.gdp_cr) * 100 : null;
    const perHead = pop ? (gross * 1e7) / pop : null;
    const withNew = sel.filter((p) => Number.isFinite(p.funding?.new_money_cr));
    const newMoney = withNew.reduce((t, p) => t + p.funding.new_money_cr, 0);
    const quickN = sel.filter((p) => p.months != null && p.months <= 12).length;
    const mix = STRAIN_ORDER.map((k) => [k, sel.filter((p) => p.funding?.strain === k).length]).filter(([, n]) => n);
    const routeCount = new Map();
    for (const p of sel) for (const r of uniq((p.funding?.routes || []).map((x) => x.route))) routeCount.set(r, (routeCount.get(r) || 0) + 1);
    const topRoutes = [...routeCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    const bars = costed.filter((p) => p.cost_cr !== 0).sort((a, b) => Math.abs(b.cost_cr) - Math.abs(a.cost_cr))
      .map((p) => ({ label: p.name, value: p.cost_cr, href: `#/policy/${p.id}` }));
    view().querySelector('#ss-n').textContent = plural(sel.length, 'idea', 'ideas');
    view().querySelector('#ss-c').textContent = `${fmtCrore(gross)} a year${saves ? `, saves ${fmtCrore(saves)}` : ''}`;
    out.innerHTML = !sel.length ? '<div class="empty">Choose at least one idea, or start with a ready-made package.</div>' : `
      <div class="totals" aria-live="polite">
        <div><span class="l">Ideas chosen</span><b>${sel.length}</b><div class="d">${notCosted ? `${notCosted} without a cost estimate` : 'All have a cost estimate'}</div></div>
        <div><span class="l">Cost each year</span><b>${fmtCrore(gross)}</b>
          <div class="d">${perHead != null ? `About ${fmtRupees(perHead)} per Indian a year. ` : ''}${pctExp != null ? `${fmtPct(pctExp, 2)} of what all governments spend.` : ''}</div></div>
        ${saves ? `<div><span class="l">Saves each year</span><b>${fmtCrore(saves)}</b>
          <div class="d">From ${plural(nSaving, 'idea', 'ideas')} that cut waste. An estimate, shown apart from the cost; see the idea for its caveats.</div></div>` : ''}
        <div><span class="l">People and places reached</span><b>${fmtCount(reach)}</b><div class="d">Added up across ideas, so one person can count more than once</div></div>
        ${withNew.length ? `<div><span class="l">${newMoney < 0 ? 'Saves, after existing funds' : 'New money, after existing funds'}</span><b>${fmtCrore(Math.abs(newMoney))}</b>
          <div class="d">A year, for the ${plural(withNew.length, 'idea', 'ideas')} with an estimate, after using money that already exists for the same purpose.</div></div>` : ''}
        ${mix.length ? `<div><span class="l">People notice</span><b>${quickN} of ${sel.length}</b><div class="d">ideas are felt within a year</div></div>` : ''}
      </div>
      ${mix.length ? `<div class="chart" style="margin-top:16px">
        <h3>Strain on the budget</h3>
        <p class="sub">How much new money each chosen idea needs. <a href="#/leaders?s=money">Where the money can come from</a>.</p>
        <div class="mixbar" role="img" aria-label="${esc(mix.map(([k, n]) => `${STRAIN[k].label}: ${n}`).join(', '))}">${mix.map(([k, n]) => `<span data-k="${k}" style="flex:${n}">${n}</span>`).join('')}</div>
        <div class="legend">${mix.map(([k, n]) => `<span><i class="sw" data-k="${k}"></i>${esc(STRAIN[k].label)}: <b>${n}</b></span>`).join('')}</div>
        ${topRoutes.length ? `<h3 style="margin-top:18px">Money these ideas can draw on</h3>
          <ul class="route-tally">${topRoutes.map(([r, n]) => `<li><a href="#/ideas?route=${esc(r)}">${esc(routeName(r))}</a><span>${plural(n, 'idea', 'ideas')}</span></li>`).join('')}</ul>` : ''}
      </div>` : ''}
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
      const rows = [['id', 'idea', 'started_in', 'proof', 'reach', 'reach_unit', 'annual_cost_inr_crore', 'budget_strain', 'new_money_inr_crore', 'months_to_notice', `expected_result_at_${repl}pct`, 'result_unit']];
      for (const id of out.dataset.ids.split(',').filter(Boolean)) {
        const p = D.byId.get(id);
        const i = p.impact || {};
        rows.push([p.id, p.name, p.state, PROOF[p.evidence_level]?.label || p.evidence_level, i.reach ?? '', i.reach_unit ?? '', p.cost_cr ?? '',
          p.funding?.strain ?? '', p.funding?.new_money_cr ?? '', p.months ?? '',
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
    .sort((a, b) => isEasy(b) - isEasy(a) || a.ev_rank - b.ev_rank || a.strain_n - b.strain_n || (b.reach || 0) - (a.reach || 0));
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
  const li = (p) => `<li><a href="#/policy/${esc(p.id)}"><span><b>${isEasy(p) && p.state_code !== code ? `<span class="tag-easy">${icon('bolt', { size: 14 })}Easy win</span> ` : ''}${esc(p.name)}</b><small>${p.state_code === code ? `Since ${esc(p.year)}` : `From ${esc(p.state)}`} · ${esc(PROOF[p.evidence_level]?.label || '')}${STRAIN[p.funding?.strain] ? ` · ${esc(STRAIN[p.funding.strain].label)}` : ''}</small></span>${icon('right')}</a></li>`;
  const easyN = r.opps.filter(isEasy).length;
  return `
    <div class="state-panel">
      <h2>${esc(name)}</h2>
      <div class="score">
        <div class="indigo"><b>${r.origin.length}</b><span>ideas started here</span></div>
        <div class="gold"><b>${r.adopted.length}</b><span>ideas copied from other states</span></div>
        <div><b>${r.opps.length}</b><span>ideas proven elsewhere, not yet here</span></div>
      </div>
      ${top.length ? `<h3>Best ideas ${esc(name)} could copy next</h3>
        <p class="small muted">${easyN ? `${plural(easyN, 'easy win', 'easy wins')} first (proven, light on the budget, felt within a year), then strongest proof.` : 'Strongest proof first.'} From our sources. ${esc(name)} may already run something similar: <a href="#/contribute">tell us</a> if so.</p>
        <ul class="opp-list">${top.map(li).join('')}</ul>
        <p style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
          <a class="btn primary small" href="#/impact?p=${top.map((p) => p.id).join(',')}">${icon('calc', { size: 18 })}Cost these for all of India</a>
          <a class="btn small" href="#/ideas?missing=${code}">See all ${r.opps.length}</a>
          ${easyN ? `<a class="btn small" href="#/ideas?missing=${code}&pick=easy">${icon('bolt', { size: 18 })}Easy wins only</a>` : ''}</p>` : ''}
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

/* ---------- For leaders ---------- */

function poolBars(items) {
  const max = Math.max(...items.map((d) => d.value));
  return `<div class="bars pools">${items.map((d) => `
    <div class="bar-row" data-tip="${esc(`${d.label}: ${d.text}`)}">
      <div class="bar-label"><a href="#/leaders?s=route-${esc(d.id)}">${esc(d.label)}</a>${d.when ? `<small>${esc(d.when)}</small>` : ''}</div>
      <div class="bar-track"><div class="bar" style="width:${Math.max((d.value / max) * 100, 1).toFixed(1)}%"></div></div>
      <div class="bar-value">${esc(fmtCrore(d.value))}</div>
    </div>`).join('')}</div>`;
}

/** A fact's headline: short part big, a trailing "(year or basis)" small, long phrases at a smaller size. */
function factValue(v) {
  const m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(String(v || ''));
  const main = m ? m[1] : String(v || '');
  return `<b${main.length > 28 ? ' class="long"' : ''}>${esc(main)}</b>${m ? `<small class="fact-when">${esc(m[2])}</small>` : ''}`;
}

function leaderSource(src) {
  const list = (Array.isArray(src) ? src : [src]).filter((x) => x && safeUrl(x.url));
  return list.map((x) => `<a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">${esc(x.publisher || x.title || 'Source')}${x.year ? ` (${esc(x.year)})` : ''}</a>`).join(' · ');
}

function viewLeaders(params) {
  const Ld = D.leaders || {};
  const L = live();
  const easy = easyWins();
  const pays = L.filter((p) => p.funding?.strain === 'pays-for-itself');
  const light = L.filter((p) => p.funding?.strain === 'light');
  const quickN = L.filter((p) => p.months != null && p.months <= 12).length;
  const routes = Ld.routes || [];
  const usedBy = (id) => L.filter((p) => (p.funding?.routes || []).some((r) => r.route === id)).length;
  const rName = (id) => routes.find((r) => r.id === id)?.name || ROUTE_NAMES[id] || id;
  const fromChart = (rows) => (rows || []).filter((x) => Number.isFinite(x.value) && x.value > 0)
    .map((x) => ({ id: x.route, label: x.label || rName(x.route), value: x.value, when: x.when || '', text: x.when || '' })).sort((a, b) => b.value - a.value);
  const stateBudget = routes.find((r) => r.id === 'state-budget' && Number.isFinite(r.size_cr));
  const yearly = Ld.charts ? fromChart(Ld.charts.yearly) : routes.filter((r) => Number.isFinite(r.size_cr) && r.size_cr > 0 && r.recurring !== false && r.size_kind !== 'unspent balance')
    .map((r) => ({ id: r.id, label: r.name, value: r.size_cr, text: r.size_text || '' })).sort((a, b) => b.value - a.value);
  const stock = Ld.charts ? fromChart(Ld.charts.unspent) : routes.filter((r) => Number.isFinite(r.size_cr) && r.size_cr > 0 && (r.recurring === false || r.size_kind === 'unspent balance'))
    .map((r) => ({ id: r.id, label: r.name, value: r.size_cr, text: r.size_text || '' })).sort((a, b) => b.value - a.value);
  const lessonsV = Ld.lessons || [];
  const groups = Object.entries(Ld.voter_groups || {}).filter(([, g]) => g && g.size && g.size_text).sort((a, b) => b[1].size - a[1].size);
  setTimeout(() => {
    const f = params.get('s');
    const el = f && document.getElementById(f);
    if (el) { el.scrollIntoView({ block: 'start' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1800); }
  }, 0);
  const row = (p) => `<tr>
      <td><a href="#/policy/${esc(p.id)}"><b>${esc(p.name)}</b></a><br><span class="small muted">${esc(p.state)} · ${esc(p.sector)}</span></td>
      <td data-l="Proof">${proof(p.evidence_level)}</td>
      <td data-l="Budget">${strainChip(p)}</td>
      <td data-l="People notice">${esc(feltLabel(p.months))}</td>
      <td data-l="Who feels it">${esc((p.politics?.who || []).map((g) => groupLabel(g.group)).join(', '))}</td></tr>`;
  const head = (ic, kick, title, id, lede) => `<div class="section-head" id="${id}">
      <div><div class="kicker">${icon(ic, { size: 20 })}${kick}</div><h2>${title}</h2></div><p>${lede}</p></div>`;
  return `
    <section class="band indigo leaders-hero">
      <div class="wrap">
        <div class="kicker">${icon('podium', { size: 20 })}For chief ministers, ministers, MLAs and officials</div>
        <h1>Proven ideas that are easy to pay for, and that people notice.</h1>
        <p class="lede">Start with ideas that have good proof, need little new money and show results within a year. Pay for them from money
        that already exists for the same purpose. Then build the bigger reforms. Everything here is sourced, and we say plainly what is heavy.</p>
        <div class="stats on-band">
          <div class="stat"><b>${easy.length}</b><span>easy wins: good proof, light on the budget, felt within a year</span></div>
          <div class="stat"><b>${pays.length}</b><span>ideas that pay for themselves</span></div>
          <div class="stat"><b>${light.length}</b><span>more that are light on the budget</span></div>
          <div class="stat"><b>${quickN}</b><span>ideas people feel within a year</span></div>
        </div>
        <nav class="jump" aria-label="On this page">
          <a href="#/leaders?s=easy">${icon('bolt', { size: 18 })}Easy wins</a>
          <a href="#/leaders?s=money">${icon('wallet', { size: 18 })}Paying for it</a>
          <a href="#/leaders?s=rules">${icon('check', { size: 18 })}Spending without strain</a>
          <a href="#/leaders?s=votes">${icon('vote', { size: 18 })}What voters reward</a>
          <a href="#/leaders?s=plan">${icon('steps', { size: 18 })}A first-year plan</a>
        </nav>
      </div>
    </section>

    <section class="band">
      <div class="wrap">
        ${head('bolt', 'Easy wins', 'Start here', 'easy', 'Each has strong or good proof, needs little or no new money, and most people who benefit notice it within a year. Sorted with the lightest on the budget first.')}
        ${easy.length ? `<div class="table-wrap"><table class="stack leaders-table">
          <thead><tr><th>Idea</th><th>Proof</th><th>Budget</th><th>People notice</th><th>Who feels it</th></tr></thead>
          <tbody>${easy.map(row).join('')}</tbody></table></div>
          <p style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap"><a class="btn primary" href="#/impact?p=${easy.map((p) => p.id).join(',')}">${icon('calc', { size: 20 })}Cost all ${easy.length} for India</a>
          <a class="btn" href="#/states">${icon('pin', { size: 20 })}Easy wins my state does not have yet</a></p>`
          : '<p class="muted">The money and timing details are still being added to each idea.</p>'}
      </div>
    </section>

    <section class="band tint">
      <div class="wrap">
        ${head('wallet', 'Paying for it', 'Much of the money already exists', 'money', 'Most ideas here can be paid for, at least in part, from funds that are already set aside for the same purpose. Each pot has rules, so check them before you plan.')}
        ${yearly.length ? `<div class="chart"><h3>Money that flows every year</h3><p class="sub">Yearly budgets or spending for all of India, in ₹ crore. A big pot is not always easy to use: each has rules (see the cards below).${stateBudget ? ` Not shown, because it dwarfs the rest: the states’ own budgets, ${esc(fmtCrore(stateBudget.size_cr))} in ${esc(stateBudget.year || '')}, much of it already committed (<a href="#/leaders?s=route-state-budget">see its card</a>).` : ''}</p>${poolBars(yearly)}</div>` : ''}
        ${stock.length ? `<div class="chart" style="margin-top:16px"><h3>Money already set aside but not yet spent</h3><p class="sub">Balances at the date shown, all of India. Best for one-time costs like buildings and equipment, not salaries.</p>${poolBars(stock)}</div>` : ''}
        ${routes.length ? `<div class="route-cards">${routes.map((r) => {
          const n = usedBy(r.id);
          return `<article class="route-card" id="route-${esc(r.id)}">
            <h3>${esc(r.name)}</h3>
            ${Number.isFinite(r.size_cr) && r.size_kind !== 'estimate' ? `<p class="size">${esc(fmtCrore(r.size_cr))}<small>${esc(r.year || '')}</small></p>` : ''}
            ${r.what ? `<p>${esc(r.what)}</p>` : ''}
            ${r.pays_for ? `<p><strong>Pays for:</strong> ${esc(r.pays_for)}</p>` : ''}
            ${r.catch ? `<p><strong>The catch:</strong> ${esc(r.catch)}</p>` : ''}
            ${r.size_text || r.example ? `<details class="more rc-more"><summary>${icon('down', { size: 18 })}The numbers${r.example ? ' and an example' : ''}</summary>
              ${r.size_text ? `<p>${esc(r.size_text)}</p>` : ''}${r.example ? `<p><strong>Example:</strong> ${esc(r.example)}</p>` : ''}</details>` : ''}
            <p class="small">${n ? `<a href="#/ideas?route=${esc(r.id)}">${plural(n, 'idea here can', 'ideas here can')} use this</a> · ` : ''}${leaderSource(r.sources)}</p>
          </article>`;
        }).join('')}</div>` : '<p class="muted">The catalogue of funding sources is being compiled.</p>'}
        ${(Ld.central_schemes || []).length ? `<details class="more" style="margin-top:22px">
          <summary>${icon('down', { size: 20 })}Central schemes a state can use (${Ld.central_schemes.length})</summary>
          <div class="table-wrap" style="margin-top:12px"><table class="stack">
            <thead><tr><th>Scheme</th><th class="num">Budget 2026–27</th><th>Centre : state</th><th>Pays for</th></tr></thead>
            <tbody>${Ld.central_schemes.map((c) => `<tr><td><b>${esc(c.name)}</b>${c.ministry ? `<br><span class="small muted">${esc(c.ministry)}</span>` : ''}</td>
              <td class="num" data-l="Budget 2026–27">${Number.isFinite(c.be_2026_27_cr) ? esc(fmtCrore(c.be_2026_27_cr)) : '–'}</td>
              <td data-l="Centre : state">${esc(c.share || '–')}</td>
              <td data-l="Pays for">${esc(c.pays_for || '')} ${leaderSource(c.source)}</td></tr>`).join('')}</tbody></table></div>
        </details>` : ''}
      </div>
    </section>

    ${(Ld.principles || []).length || (Ld.fiscal_context || []).length ? `
    <section class="band">
      <div class="wrap">
        ${head('check', 'Spending without strain', 'Rules that keep a good idea affordable', 'rules', 'States have little room in their budgets. These rules come from what has worked, and from the warnings of the RBI and Finance Commissions.')}
        ${(Ld.principles || []).length ? `<ol class="principles">${Ld.principles.map((x) => `<li><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p>${x.example ? `<p class="small"><strong>Example:</strong> ${esc(x.example)}</p>` : ''}${x.source ? `<p class="small">${leaderSource(x.source)}</p>` : ''}</li>`).join('')}</ol>` : ''}
        ${(Ld.fiscal_context || []).length ? `<h3 class="sub-h" style="margin-top:28px">The money situation in the states</h3>
          <div class="facts">${Ld.fiscal_context.map((x) => `<div class="fact">${factValue(x.value)}<span>${esc(x.label)}</span>${x.detail ? `<p>${esc(x.detail)}</p>` : ''}<p class="small">${leaderSource(x.source)}</p></div>`).join('')}</div>` : ''}
      </div>
    </section>` : ''}

    <section class="band tint">
      <div class="wrap">
        ${head('vote', 'What voters reward', 'Good policy and votes: what the evidence says', 'votes', 'Leaders need a reason to act. Here is what studies and post-poll surveys show, including when large schemes did not save a government. No policy guarantees votes.')}
        ${lessonsV.length ? `<div class="vote-lessons">${lessonsV.map((x) => `
          <article class="vote-lesson">
            <div class="vl-top"><span class="ev-badge" data-s="${esc(x.strength)}" data-tip="${esc(VOTE_EV[x.strength]?.long || '')}" tabindex="0">${esc(VOTE_EV[x.strength]?.label || x.strength)}</span></div>
            <h3>${esc(x.title)}</h3>
            <p>${esc(x.text)}</p>
            ${(x.examples || []).length ? `<ul class="vl-cases">${x.examples.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
            <p class="small">${leaderSource(x.sources)}</p>
          </article>`).join('')}</div>` : '<p class="muted">The evidence review is being compiled.</p>'}
        ${groups.length ? `<h3 class="sub-h" style="margin-top:28px">Large groups of voters these ideas reach</h3>
          <div class="facts">${groups.map(([id, g]) => `<div class="fact"><b>${esc(fmtCount(g.size))}</b><span>${esc(cap(g.label) || GROUPS[id] || id)}${g.year ? ` (${esc(g.year)})` : ''}</span><p>${esc(cap(g.size_text))}</p><p class="small">${leaderSource(g.source)}</p></div>`).join('')}</div>` : ''}
      </div>
    </section>

    <section class="band">
      <div class="wrap">
        ${head('steps', 'Our suggestion', 'A simple first-year plan', 'plan', 'This is our advice, drawn from the evidence above. It is not a study result.')}
        <ol class="steps">
          <li><strong>Pick three easy wins from different departments</strong>, so results show up in several places at once. Use the list above, or <a href="#/states">see what your state is missing</a>.</li>
          <li><strong>Pay from money that already exists first:</strong> central scheme funds for the same purpose, Finance Commission grants, District Mineral Foundation money in mining districts. Ask each department what it leaves unspent.</li>
          <li><strong>Start in the districts with the worst numbers.</strong> The gains are biggest there, the cost is small, and you learn before going statewide.</li>
          <li><strong>Make the results visible.</strong> A public monthly dashboard and a named helpline turn quiet improvements into something people can see and credit.</li>
          <li><strong>Build in an independent check from day one</strong>, with a comparison group if you can. It protects good schemes when governments change.</li>
          <li><strong>Launch well before an election.</strong> Once polls are announced, the Model Code of Conduct stops new schemes. People reward services that already work, more than promises.</li>
          <li><strong>Be honest about the heavy ideas.</strong> Cash transfers and big subsidies are popular but cost a lot every year, and they did not save several governments. If you choose one, name the money that pays for it.</li>
        </ol>
        <p class="small muted">This playbook is non-partisan. It includes schemes from governments of every party and judges them only on evidence.</p>
      </div>
    </section>`;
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

      <h2>Money: will it strain the budget?</h2>
      <p>Each idea gets a budget rating, based on the <em>new</em> money all of India would need each year after using funds that already
      exist for the same purpose (for example a central scheme, Finance Commission grants or District Mineral Foundation money):</p>
      <div class="grade-list">${STRAIN_ORDER.map((k) => `<div><span>${strainChip({ funding: { strain: k } })}</span><span>${esc(STRAIN[k].long)}</span></div>`).join('')}</div>
      ${(() => {
        const F = D.context.fiscal || {};
        if (!F.population || !F.gg_exp_cr) return '';
        return `<p>For scale: there are about ${esc(fmtCount(F.population))} Indians, and all governments together spend about ${esc(fmtCrore(F.gg_exp_cr))}
        a year (${esc(F.gg_exp_year || '')}). So ₹5,000 crore is about ${esc(fmtRupees(5000 * 1e7 / F.population))} a person, or ${esc(fmtPct(5000 / F.gg_exp_cr * 100, 2))} of all government spending.</p>`;
      })()}
      <p>Each idea page shows the working, the funds it can draw on, any measured savings, and a way to start small.
      <a href="#/leaders?s=money">See every source of money, its size and its rules</a>.</p>

      <h2>Votes: why would a leader back it?</h2>
      <p>Each idea says who feels it, how soon people notice it and how visible it is. Where a study or a post-poll survey links the policy
      to election results, we show it with a label: <em>Strong evidence</em> (a careful study of election results), <em>Suggestive</em>
      (survey data, not proof of cause), <em>Mixed</em>, or <em>Commentary only</em>. Most policies have never been studied this way. Elections
      turn on many things, and no policy guarantees votes. We include schemes from governments of every party and do not take sides.</p>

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
        <li>Settle the <b>open checks</b>: about 80 points our research could not confirm, listed in <code>OPEN-CHECKS.md</code> with what to look for. Each is a good first contribution.</li>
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
    'reach', 'reach_unit', 'annual_cost_inr_crore', 'expected_outcome_full_effect', 'outcome_unit', 'budget_strain', 'new_money_inr_crore', 'funding_routes',
    'months_to_notice', 'visibility', 'who_feels_it', 'copied_by', 'source_urls']];
  for (const p of list) {
    const r = headlineResult(p) || {};
    const i = p.impact || {};
    rows.push([p.id, p.name, p.official_name || '', p.state, p.year, p.sector, p.lesson ? 'yes' : 'no', p.evidence_level, p.national_status || '', r.metric || '', r.value || '',
      i.reach ?? '', i.reach_unit ?? '', i.annual_cost_cr ?? '', i.outcome_value ?? '', i.outcome_unit ?? '',
      p.funding?.strain ?? '', p.funding?.new_money_cr ?? '', (p.funding?.routes || []).map((x) => x.route).join('; '),
      p.months ?? '', p.politics?.visibility ?? '', (p.politics?.who || []).map((x) => x.group).join('; '),
      (p.replicated_in || []).map((x) => x.state).join('; '), p.sources.map((s) => s.url).join(' ')]);
  }
  return toCsv(rows);
}

/* ---------- router ---------- */

const TITLES = {
  '': 'India States Playbook: good ideas from one state, for every state',
  ideas: 'All ideas · India States Playbook',
  impact: 'Impact calculator · India States Playbook',
  leaders: 'For leaders: easy wins, paying for it, what voters reward · India States Playbook',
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
    case 'leaders': html = viewLeaders(params); break;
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
  // A printed brief should show the full vote evidence, not a folded list.
  let opened = [];
  window.addEventListener('beforeprint', () => {
    opened = [...document.querySelectorAll('main details.more-ev:not([open])')];
    opened.forEach((d) => { d.open = true; });
  });
  window.addEventListener('afterprint', () => { opened.forEach((d) => { d.open = false; }); opened = []; });
  route();
}

main();

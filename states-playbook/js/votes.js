// The vote estimate: how many votes an idea could bring, worked out in the open.
//
//   swing (points of the vote) = B × c × k × w
//     B = share of all voters who live in households that directly benefit in a five-year term
//     c = rise in support among those voters, from careful studies of similar policies (low / central / high)
//     k = how clearly people will credit the government that runs it (state-branded, shared, unclear)
//     w = how big the change is for a family: a new benefit (1), a better version of something they already
//         get (½), or a small improvement (⅕). The studies behind c mostly measure big, new benefits.
//   minus the same sum for groups that lose something.
//   extra votes in a typical seat = swing × votes cast per seat
//   seats won by fewer votes than that = seats whose winning margin (as % of votes cast) is below the swing
//
// It is an estimate, not a promise: elections turn on many things. Every input is in data/votes.json and
// on each idea, with its source, so anyone can check or change it.

import { esc, fmtCount } from './util.js';

export const INTENSITY = {
  new: { w: 1, label: 'a new benefit families did not have', short: 'New benefit' },
  better: { w: 0.5, label: 'a better version of something families already get, so it counts half', short: 'Better version' },
  small: { w: 0.2, label: 'a small improvement to something families already get, so it counts one fifth', short: 'Small improvement' },
};

export const VOTE_TYPES = {
  'cash-transfer': 'Cash in hand',
  'private-goods': 'Goods or services handed to families',
  'health-care': 'Free or nearer health care',
  schooling: 'Better schooling',
  'local-works': 'Visible local works',
  'power-water-supply': 'Power and water supply',
  safety: 'Safety and policing',
  'service-delivery': 'Faster, cleaner government services',
  'disaster-relief': 'Protection from disasters',
  'jobs-income': 'Jobs and income',
  'rules-reforms': 'Rules that cost some people',
  representation: 'Reserved seats or jobs',
};

// Levels, by the central swing in points of the vote (see the Method page for why these cut-offs).
export const VOTE_LEVELS = {
  high: { n: 3, min: 1, label: 'Strong vote gain', short: 'Strong' },
  medium: { n: 2, min: 0.3, label: 'Some vote gain', short: 'Some' },
  low: { n: 1, min: 0.02, label: 'Small vote gain', short: 'Small' },
  none: { n: 0, min: -Infinity, label: 'Little vote gain', short: 'Little' },
};

const sum = (a) => a.reduce((s, x) => s + x, 0);

/** Margins (as % of votes cast) and mean votes per seat for a state code, or pooled across all elections. */
export function seatData(V, code) {
  const els = V?.elections || {};
  if (code && els[code]?.margins_pct?.length) {
    const e = els[code];
    return { code, label: `${e.state} ${e.year}`, state: e.state, year: e.year, margins: e.margins_pct, votesPerSeat: e.mean_votes_per_seat, seats: e.margins_pct.length };
  }
  const all = Object.values(els).filter((e) => e.margins_pct?.length);
  if (!all.length) return null;
  const margins = all.flatMap((e) => e.margins_pct);
  const votes = sum(all.map((e) => (e.mean_votes_per_seat || 0) * e.margins_pct.length)) / margins.length;
  return { code: '', label: `${all.length} recent state elections`, margins, votesPerSeat: votes, seats: margins.length, elections: all.length };
}

/** The estimate for one idea, or null when its reach or type is unknown. */
export function voteEstimate(p, V) {
  const v = p?.votes;
  const T = V?.types?.[v?.type];
  if (!v || !T?.conversion || !Number.isFinite(v.beneficiary_voters) || !V.electors) return null;
  const E = V.electors;
  const B = Math.min(1, v.beneficiary_voters / E);
  const lost = sum((v.losers || []).map((l) => (Number.isFinite(l.voters) ? l.voters : 0)));
  const L = Math.min(1, lost / E);
  const k = V.credit?.[v.credit]?.value ?? V.credit?.unclear?.value ?? 0.5;
  const w = INTENSITY[v.intensity]?.w ?? 1;
  const c = T.conversion;
  const at = (x) => (B - L) * x * k * w;
  return {
    B, L, k, w, intensity: v.intensity || 'new', type: v.type, typeLabel: VOTE_TYPES[v.type] || v.type, credit: v.credit,
    voters: v.beneficiary_voters, households: v.beneficiary_households, losers: v.losers || [],
    conv: c, positive: T.positive, total: T.total, byAnalogy: !!c.by_analogy || !!T.by_analogy,
    low: at(c.low), central: at(c.central), high: at(c.high),
  };
}

export function voteLevel(est) {
  if (!est) return null;
  return Object.keys(VOTE_LEVELS).find((k) => est.central >= VOTE_LEVELS[k].min) || 'none';
}

/** Extra votes in a typical seat, and how many seats were won by fewer votes, for a swing in points. */
export function seatsInReach(swing, S) {
  if (!S || !Number.isFinite(swing)) return null;
  const extra = (swing / 100) * S.votesPerSeat;
  const n = swing > 0 ? S.margins.filter((m) => m < swing).length : 0;
  return { extra, n, of: S.seats, per100: (n / S.seats) * 100 };
}

/** Add up several ideas. Overlaps (the same family helped twice) make the true total somewhat lower. */
export function combine(ests) {
  const xs = ests.filter(Boolean);
  return { low: sum(xs.map((e) => e.low)), central: sum(xs.map((e) => e.central)), high: sum(xs.map((e) => e.high)), voters: sum(xs.map((e) => e.voters || 0)), n: xs.length };
}

export const fmtPts = (x) => {
  if (!Number.isFinite(x)) return '–';
  const a = Math.abs(x);
  if (a < 0.005) return '0';
  const s = a >= 10 ? a.toFixed(0) : a >= 1 ? a.toFixed(1) : a.toFixed(2);
  return `${x < 0 ? '−' : '+'}${s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s}`;
};
export const fmtVotes = (x) => {
  if (!Number.isFinite(x)) return '–';
  const a = Math.abs(x);
  const r = a >= 10000 ? Math.round(a / 1000) * 1000 : a >= 1000 ? Math.round(a / 100) * 100 : a >= 100 ? Math.round(a / 10) * 10 : Math.round(a);
  return `${x < 0 ? '−' : ''}${new Intl.NumberFormat('en-IN').format(r)}`;
};

/** One small square per seat (or per 1% of seats when there are many), lit where the margin is below the swing. */
export function seatSquares(S, swing, { title = '' } = {}) {
  if (!S) return '';
  const sorted = [...S.margins].sort((a, b) => a - b);
  const many = sorted.length > 420;
  const cells = many
    ? Array.from({ length: 100 }, (_, i) => sorted[Math.floor(((i + 0.5) / 100) * sorted.length)])
    : sorted;
  const lit = cells.filter((m) => swing > 0 && m < swing).length;
  const label = `${title} ${lit} of ${cells.length} ${many ? 'in every 100 seats' : 'seats'} were won by fewer votes than this.`;
  return `<div class="seat-squares${many ? ' per100' : ''}" role="img" aria-label="${esc(label.trim())}">${cells.map((m) => `<i class="${swing > 0 && m < swing ? 'on' : ''}" title="Won by ${esc(m.toFixed(1))}% of the vote"></i>`).join('')}</div>`;
}

export const votersText = (n) => `${fmtCount(n)} voters`;

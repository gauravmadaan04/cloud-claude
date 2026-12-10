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
//   seats won by fewer votes than that = seats whose winning margin, in votes, is below the swing × that
//   election's votes cast per seat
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
  high: { n: 3, min: 0.75, label: 'Strong vote gain', short: 'Strong' },
  medium: { n: 2, min: 0.25, label: 'Some vote gain', short: 'Some' },
  low: { n: 1, min: 0.05, label: 'Small vote gain', short: 'Small' },
  none: { n: 0, min: -Infinity, label: 'Little vote gain', short: 'Little' },
};

const sum = (a) => a.reduce((s, x) => s + x, 0);

/** Seats for a state code (its latest election), or pooled across all elections: each with its margin in votes. */
export function seatData(V, code) {
  const els = V?.elections || {};
  const list = (e) => (e.margins_votes || []).map((mv, i) => ({ mv, vps: e.mean_votes_per_seat, name: e.seat_names?.[i] || '', pct: e.margins_pct?.[i] }));
  if (code && els[code]?.margins_votes?.length) {
    const e = els[code];
    const seats = list(e);
    return { code, label: `${e.state} ${e.year}`, state: e.state, year: e.year, list: seats, votesPerSeat: e.mean_votes_per_seat, seats: seats.length, elections: 1 };
  }
  const all = Object.values(els).filter((e) => e.margins_votes?.length);
  if (!all.length) return null;
  const seats = all.flatMap(list);
  const votes = sum(seats.map((x) => x.vps)) / seats.length;
  return { code: '', label: `${all.length} recent state elections`, list: seats, votesPerSeat: votes, seats: seats.length, elections: all.length };
}

/** Share of seats won by less than x% of the votes cast, as a percentage. */
export function shareUnder(S, x) {
  return S ? (S.list.filter((s) => s.mv < (x / 100) * s.vps).length / S.seats) * 100 : null;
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
  const n = swing > 0 ? S.list.filter((s) => s.mv < (swing / 100) * s.vps).length : 0;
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

/** One small square per seat (or per 1% of seats when there are many), gold where the margin is below the gain. */
export function seatSquares(S, swing, { title = '' } = {}) {
  if (!S) return '';
  const sorted = [...S.list].sort((a, b) => a.mv / a.vps - b.mv / b.vps);
  const many = sorted.length > 420;
  const cells = many ? Array.from({ length: 100 }, (_, i) => sorted[Math.floor(((i + 0.5) / 100) * sorted.length)]) : sorted;
  const tipped = (s) => swing > 0 && s.mv < (swing / 100) * s.vps;
  const lit = cells.filter(tipped).length;
  const label = `${title} ${lit} of ${cells.length} ${many ? 'in every 100 seats' : 'seats'} were won by fewer votes than this.`;
  const fmt = new Intl.NumberFormat('en-IN');
  return `<div class="seat-squares${many ? ' per100' : ''}" role="img" aria-label="${esc(label.trim())}">${cells.map((s) => `<i class="${tipped(s) ? 'on' : ''}" title="${esc(`${s.name ? `${s.name}: ` : ''}won by ${fmt.format(s.mv)} votes`)}"></i>`).join('')}</div>`;
}

/** Names of the closest seats the gain would have covered, for a state. */
export function tippedSeats(S, swing, max = 12) {
  if (!S?.code || !(swing > 0)) return [];
  return S.list.filter((s) => s.name && s.mv < (swing / 100) * s.vps).sort((a, b) => a.mv - b.mv).slice(0, max);
}

export const votersText = (n) => `${fmtCount(n)} voters`;

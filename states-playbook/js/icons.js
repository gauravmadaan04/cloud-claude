// Simple line icons (24×24, drawn in currentColor). Each topic and action has a picture as well as a word,
// which helps readers who scan rather than read.
const P = {
  // topics
  'Health': '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M12 8v8M8 12h8"/>',
  'Education': '<path d="M3 5.8c3-1.2 6-1 9 .9 3-1.9 6-2.1 9-.9v12.6c-3-1.2-6-1-9 .9-3-1.9-6-2.1-9-.9z"/><path d="M12 6.7v12.6"/>',
  'Nutrition & Food': '<path d="M3 11.5h18c0 4.7-4 8.5-9 8.5s-9-3.8-9-8.5z"/><path d="M8.5 8c0-1.6 1.2-1.6 1.2-3.5M12.5 8c0-1.6 1.2-1.6 1.2-3.5"/>',
  'Women & Safety': '<circle cx="12" cy="5.8" r="2.8"/><path d="M12 9.6c-3 0-4.6 3.2-5.6 8h11.2c-1-4.8-2.6-8-5.6-8z"/><path d="M10.2 17.6V21M13.8 17.6V21"/>',
  'Mobility': '<rect x="4.5" y="3" width="15" height="15" rx="3"/><path d="M4.5 10.5h15M8 18v3M16 18v3"/><circle cx="8.3" cy="14.3" r=".9"/><circle cx="15.7" cy="14.3" r=".9"/>',
  'Agriculture': '<path d="M12 21v-9"/><path d="M12 12.5c0-4.4 3.2-7.5 8.5-7.5 0 4.4-3.2 7.5-8.5 7.5z"/><path d="M12 15c0-3.5-2.7-6-7.5-6 0 3.5 2.7 6 7.5 6z"/>',
  'Water': '<path d="M12 3c3.6 4.6 6.2 8 6.2 11.2a6.2 6.2 0 0 1-12.4 0C5.8 11 8.4 7.6 12 3z"/><path d="M9.2 14.5a2.8 2.8 0 0 0 2.8 2.8"/>',
  'Energy & Climate': '<circle cx="12" cy="12" r="4"/><path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  'Governance': '<path d="M3 9.2 12 4l9 5.2"/><path d="M5.5 10v8M9.8 10v8M14.2 10v8M18.5 10v8M3 20.5h18"/>',
  'Urban & Sanitation': '<path d="M3 21V10.5l5-2.8V21M8 21V4h8v17M16 21v-9.5h5V21"/><path d="M2 21h20M11 8h2M11 11.5h2M11 15h2"/>',
  'Disaster Resilience': '<path d="M12 3 19.5 6v5.8c0 4.4-3.2 7.9-7.5 9.2-4.3-1.3-7.5-4.8-7.5-9.2V6z"/><path d="m9 12 2.2 2.2L15.2 10"/>',
  'Jobs & Livelihoods': '<rect x="3" y="7.5" width="18" height="12.5" rx="2.2"/><path d="M8.5 7.5V5.8A2 2 0 0 1 10.5 3.8h3a2 2 0 0 1 2 2v1.7M3 12.5h18"/>',
  'Social Protection': '<path d="M3 12a9 9 0 0 1 18 0z"/><path d="M12 12v6.2a2.1 2.1 0 0 0 4.2 0"/>',
  // actions and labels
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.2a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.5"/>',
  rupee: '<path d="M7 4h10M7 8.5h10M7 4h3.6a4.5 4.5 0 0 1 0 9H7l8 7"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.4 2.7-6.2 6-6.2s6 2.8 6 6.2"/><circle cx="17.2" cy="9" r="2.5"/><path d="M16.3 14.1c2.9.3 4.7 2.8 4.7 5.9"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.4 2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  alert: '<path d="M12 3.5 21.5 20h-19z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  speaker: '<path d="M4 9.2v5.6h3.8L13 19V5L7.8 9.2z"/><path d="M16.4 8.6a4.8 4.8 0 0 1 0 6.8M18.8 6.2a8.2 8.2 0 0 1 0 11.6"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  print: '<path d="M7 9V3.5h10V9"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  home: '<path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
  map: '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.8"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="1.8"/><rect x="8.2" y="13" width="7.5" height="7.5" rx="1.8"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7h7M8.5 11.5h.1M12 11.5h.1M15.5 11.5h.1M8.5 15h.1M12 15h.1M15.5 15h.1M8.5 18h.1M12 18h3.5"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5M12 8v4.2l3 1.8"/>',
  book: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 3.5 2 3.5H5"/>',
  steps: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-5M12 16V8M16 16v-3"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  wallet: '<path d="M4 7.5h14.5a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5.5A2.5 2.5 0 0 1 3 17.5v-11A2.5 2.5 0 0 1 5.5 4H16v3.5"/><circle cx="16.5" cy="13.8" r="1.1"/>',
  vote: '<path d="M4 13h16v7.5H4z"/><path d="M7.5 13V4.5h9V13"/><path d="m10 8.8 1.6 1.6L14.5 7.5"/>',
  podium: '<path d="M3.5 20.5h17M5.5 20.5V15h4.2v5.5M9.7 20.5V11h4.6v9.5M14.3 20.5V16.5h4.2v4"/><path d="m12 3 1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z"/>',
  bolt: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
  seed: '<path d="M12 21v-7"/><path d="M12 14c0-4.4 3.2-7.5 8-7.5 0 4.4-3.2 7.5-8 7.5zM12 16.5c0-3.3-2.5-5.8-6.5-5.8 0 3.3 2.5 5.8 6.5 5.8z"/>',
  bank: '<path d="M3 9 12 4l9 5"/><path d="M4.5 9.5h15M6 10v7M10 10v7M14 10v7M18 10v7M3.5 20h17M4.5 17.5h15"/>',
  text: '<path d="M4 19 9 5l5 14M5.8 14h6.4M15 19l3-8 3 8M15.9 16.5h4.2"/>',
};

/** Inline SVG icon. Decorative by default (aria-hidden); pass a label to make it meaningful. */
export function icon(name, { size = 22, label = '', cls = '' } = {}) {
  const body = P[name] || P.sparkle;
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${a11y}>${body}</svg>`;
}

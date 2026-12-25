/* ============================================================
   القلعة — أيقونات SVG (بدون أي ملفات خارجية)
   ============================================================ */

const P = {
  caps: `<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/>`,
  bolt: `<path d="M13 2 4.5 13.5H11l-1.2 8.5L19.5 10H13z" fill="currentColor" stroke="none"/>`,
  pot: `<path d="M4 11h16"/><path d="M5.5 11c0 4 2.9 6.5 6.5 6.5S18.5 15 18.5 11"/><path d="M9 7.5c0-1 1.2-1.6 1.2-2.6S9 3.5 9 2.5"/><path d="M13.5 7.5c0-1 1.2-1.6 1.2-2.6s-1.2-1.4-1.2-2.4"/>`,
  drop: `<path d="M12 2.8c3.9 5 5.8 7.4 5.8 9.9A5.8 5.8 0 0 1 12 18.5 5.8 5.8 0 0 1 6.2 12.7c0-2.5 1.9-4.9 5.8-9.9Z"/>`,
  people: `<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5c0-3.1 2.5-5 5.5-5s5.5 1.9 5.5 5"/><path d="M16 5.6a3 3 0 0 1 0 5.6"/><path d="M17.4 14.8c2 .5 3.3 2.2 3.3 4.7"/>`,
  smile: `<circle cx="12" cy="12" r="9"/><path d="M8.4 14c.9 1.4 2.2 2.2 3.6 2.2s2.7-.8 3.6-2.2"/><path d="M9 9.5h.01M15 9.5h.01"/>`,
  meh: `<circle cx="12" cy="12" r="9"/><path d="M8.5 15h7"/><path d="M9 9.5h.01M15 9.5h.01"/>`,
  frown: `<circle cx="12" cy="12" r="9"/><path d="M8.4 16c.9-1.4 2.2-2.2 3.6-2.2s2.7.8 3.6 2.2"/><path d="M9 9.5h.01M15 9.5h.01"/>`,
  stim: `<rect x="3.5" y="8" width="17" height="8" rx="2.4"/><path d="M9.5 12h5M12 9.5v5"/>`,
  rad: `<circle cx="12" cy="12" r="2.3" fill="currentColor" stroke="none"/><path d="M12 3.2a8.8 8.8 0 0 1 4.4 1.2l-3 4.4M19.9 14.6a8.8 8.8 0 0 1-2.7 4.3l-2.6-3.5M6.9 18.9a8.8 8.8 0 0 1-3-4.6l4.6-1.1"/>`,
  list: `<path d="M8 6h12M8 12h12M8 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>`,
  chevronDown: `<path d="m6 9 6 6 6-6"/>`,
  chevronUp: `<path d="m6 15 6-6 6 6"/>`,
  chevronLeft: `<path d="m14 6-6 6 6 6"/>`,
  chevronRight: `<path d="m10 6 6 6-6 6"/>`,
  close: `<path d="M6 6l12 12M18 6 6 18"/>`,
  hammer: `<path d="M14.5 3.5 20 9l-2.5 2.5-5.5-5.5z"/><path d="m11.5 8.5 4 4L6 22H2v-4z"/>`,
  compass: `<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z" fill="currentColor" stroke="none"/>`,
  clipboard: `<rect x="5" y="4.5" width="14" height="16.5" rx="2.2"/><path d="M9 4.5V3.2h6v1.3"/><path d="m8.8 12.6 2.2 2.2 4.2-4.4"/>`,
  gear: `<circle cx="12" cy="12" r="3.1"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.1a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4Z"/>`,
  hand: `<path d="M8 12V6.4a1.6 1.6 0 0 1 3.2 0V11"/><path d="M11.2 10.6V4.6a1.6 1.6 0 0 1 3.2 0v6"/><path d="M14.4 11V6.4a1.6 1.6 0 0 1 3.2 0V14c0 4-2.6 6.6-6.2 6.6S5.6 18.4 5.6 15v-3.2a1.6 1.6 0 0 1 2.8-1.1"/>`,
  play: `<path d="M7 4.5 19 12 7 19.5z" fill="currentColor" stroke="none"/>`,
  sound: `<path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4z"/><path d="M15.5 8.8a4.5 4.5 0 0 1 0 6.4M18 6.2a8 8 0 0 1 0 11.6"/>`,
  mute: `<path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>`,
  crest: `<path d="M12 2.5 20 6v6.2c0 4.6-3.3 7.9-8 9.3-4.7-1.4-8-4.7-8-9.3V6z" fill="none"/><path d="M8.5 16v-5l1.4-.9 1.4.9V9.4L12 8.6l1.2.8V11l1.4-.9 1.4.9v5z" fill="currentColor" stroke="none" opacity=".9"/><path d="M7.6 17.4h8.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  flame: `<path d="M12 22c4 0 6.4-2.7 6.4-6 0-4.4-4-6.2-4-10.5 0-1.1-.4-2.2-1.2-3.5-.4 3-2 4.2-3.5 6.2C8 10.3 6.6 11.9 6.6 15c0 3.7 2 7 5.4 7Z"/><path d="M12 21.4c1.7 0 2.8-1.3 2.8-2.8 0-2-1.9-2.6-1.9-4.6-1 1.1-1.6 1.8-2.2 2.7-.5.8-.7 1.4-.7 2.1 0 1.4 1 2.6 2 2.6Z" fill="currentColor" opacity=".35" stroke="none"/>`,
  bug: `<ellipse cx="12" cy="13" rx="4" ry="6"/><path d="M12 7V3.5M9 8 6.5 4.8M15 8l2.5-3.2M8 11.5H4M8 15H4.6M16 11.5h4M16 15h3.4M9 19l-2.4 2.4M15 19l2.4 2.4M12 19v2.4"/>`,
  skull: `<path d="M12 2.8c-4.6 0-7.4 3.2-7.4 7.4 0 2.5 1 4.6 2.8 5.9v3.1h9.2v-3.1c1.8-1.3 2.8-3.4 2.8-5.9 0-4.2-2.8-7.4-7.4-7.4Z"/><circle cx="9.3" cy="10.6" r="1.6" fill="currentColor" stroke="none"/><circle cx="14.7" cy="10.6" r="1.6" fill="currentColor" stroke="none"/><path d="M10.5 20.6v2M13.5 20.6v2"/>`,
  clock: `<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3.2 2"/>`,
  heart: `<path d="M12 20.5S3.8 15.7 3.8 10.2A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 8.2 2.6c0 5.5-8.2 10.3-8.2 10.3Z"/>`,
  shield: `<path d="M12 2.8 20 6v6.1c0 4.6-3.3 8-8 9.4-4.7-1.4-8-4.8-8-9.4V6z"/>`,
  star: `<path d="m12 3 2.7 5.7 6.1.8-4.5 4.2 1.2 6.1L12 16.9 6.5 19.8l1.2-6.1L3.2 9.5l6.1-.8z"/>`,
  lock: `<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.2"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/>`,
  check: `<path d="m4.5 12.5 5 5L20 6.5"/>`,
  plus: `<path d="M12 5v14M5 12h14"/>`,
  minus: `<path d="M5 12h14"/>`,
  arrowUp: `<path d="M12 20V4M5.5 10.5 12 4l6.5 6.5"/>`,
  arrowLeft: `<path d="M20 12H4M10.5 5.5 4 12l6.5 6.5"/>`,
  rocket: `<path d="M12 2.5c3.4 2 5.4 5.4 5.4 9.4 0 2-.5 3.9-1.5 5.8H8.1a13 13 0 0 1-1.5-5.8c0-4 2-7.4 5.4-9.4Z"/><circle cx="12" cy="9" r="2"/><path d="M8.1 17.7 5.5 21M15.9 17.7 18.5 21"/>`,
  bed: `<path d="M3 19v-8.5h18V19M3 19v2M21 19v2"/><path d="M6.5 10.5V8a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 12.5 8v2.5"/><path d="M3 15h18"/>`,
  crate: `<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>`,
  flask: `<path d="M9 3h6M10 3v6.2L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9.2V3"/><path d="M7.5 15h9"/>`,
  tools: `<path d="M14.5 6.5a3.5 3.5 0 0 1-4.6 4.6L4.5 16.8v3.7h3.7l5.7-5.4a3.5 3.5 0 0 1 4.6-4.6"/><path d="m16.5 3 4.5 4.5-2 2L14.5 5z"/>`,
  radio: `<rect x="3" y="8" width="18" height="12" rx="2.2"/><circle cx="8.5" cy="14" r="2.4"/><path d="M14 12h4M14 15.5h4"/><path d="M7 8V4.5M11 8V4.5"/>`,
  weight: `<path d="M6.5 8h11l2.5 12H4z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>`,
  mic: `<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7"/>`,
  cross: `<path d="M9.5 3h5v6.5H21v5h-6.5V21h-5v-6.5H3v-5h6.5z"/>`,
  door: `<path d="M5 21V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v17"/><path d="M3 21h18"/><circle cx="13" cy="12" r="1" fill="currentColor" stroke="none"/>`,
  gun: `<path d="M3 8.5h13l3 3h2.5v3H15l-2 3.5H9l1.5-3.5H7.5L4 12z"/><path d="M7 14.5 5 19"/>`,
  shirt: `<path d="m8 3 4 2 4-2 4 3.5-2.5 3V21H6.5V9.5L4 6.5z"/>`,
  sparkles: `<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>`,
  gift: `<rect x="3.5" y="9" width="17" height="12" rx="1.8"/><path d="M2.5 9h19v4h-19zM12 9v12"/><path d="M12 9C9 9 7 8 7 5.8 7 4 8.6 3 10 3.6c1.6.7 2 3 2 5.4Zm0 0c3 0 5-1 5-3.2C17 4 15.4 3 14 3.6c-1.6.7-2 3-2 5.4Z"/>`,
  map: `<path d="m3 6.5 6-2.5 6 2.5 6-2.5v14L15 20.5 9 18 3 20.5z"/><path d="M9 4v14M15 6.5v14"/>`,
  trash: `<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/><path d="M10.5 10.5v6M13.5 10.5v6"/>`,
  upgrade: `<path d="M12 20V7M6 12.5 12 6.5l6 6"/><path d="M4 4h16"/>`,
  skullCross: `<circle cx="12" cy="12" r="9"/><path d="m8 8 8 8M16 8l-8 8"/>`,
  crown: `<path d="m3 17 2-9 4.5 4L12 5l2.5 7L19 8l2 9z"/><path d="M5 20h14"/>`,
  info: `<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6h.01"/>`,
  refresh: `<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4.5h-4.5"/>`,
  send: `<path d="m21 3-9.5 18-2.3-7.2L2 11z"/><path d="M21 3 9.2 13.8"/>`,
  userPlus: `<circle cx="9.5" cy="8" r="3.5"/><path d="M3 20c0-3.6 2.9-6 6.5-6 1.5 0 2.9.4 4 1.2"/><path d="M18 13v6M15 16h6"/>`,
  clockSmall: `<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 1.8"/>`,
};

export function icon(name, cls = '') {
  const body = P[name] || P.info;
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-ico]').forEach((el) => {
    el.innerHTML = icon(el.dataset.ico);
    el.removeAttribute('data-ico');
  });
}

export const ICONS = P;

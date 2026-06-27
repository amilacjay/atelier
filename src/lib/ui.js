// Shared presentation helpers for the Atelier UI.

/** Convert a #rrggbb hex to an rgba() string at the given alpha. */
export const hexA = (hex, a = 1) => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** A tasteful striped "fabric swatch" background derived from an outfit color. */
export const tile = (color) =>
  `repeating-linear-gradient(125deg, var(--stripe), var(--stripe) 9px, transparent 9px, transparent 19px),` +
  ` linear-gradient(160deg, ${hexA(color, 0.55)}, var(--solid))`;

/** Left-rail navigation definition. */
export const NAV = [
  { id: 'studio',  label: 'Studio',  short: 'Try-On', icon: '◈' },
  { id: 'avatar',  label: 'Avatar',  short: 'Avatar', icon: '✦' },
  { id: 'market',  label: 'Market',  short: 'Shop',   icon: '▦' },
  { id: 'compare', label: 'Compare', short: 'Vs',     icon: '⇆', pro: true },
  { id: 'closet',  label: 'Closet',  short: 'Closet', icon: '❒' },
];

/** [crumb, fallback title] per screen. */
export const SCREEN_TITLES = {
  studio:  ['Try-On Studio', 'Try-On Studio'],
  avatar:  ['Avatar Studio', 'Create Your Body'],
  market:  ['Marketplace', 'Discover Outfits'],
  compare: ['Comparison', 'A · B'],
  closet:  ['Virtual Closet', 'My Wardrobe'],
};

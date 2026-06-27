// Central description of every body parameter: label, unit, how it deforms
// the mesh ('kind'), and fallback ranges used before the model calibrates.

export const buildLabel = (v) => (v < 92 ? 'Slim' : v < 104 ? 'Average' : v < 116 ? 'Curvy' : 'Plus');
const pct = (v) => `${v}%`;

export const PARAM_META = {
  height:    { label: 'Height',     unit: 'cm', kind: 'height', region: 'height', min: 150, max: 200, def: 170 },
  chest:     { label: 'Chest / Bust', unit: 'cm', kind: 'girth', region: 'chest', min: 74, max: 130, def: 96 },
  waist:     { label: 'Waist',      unit: 'cm', kind: 'girth', region: 'waist', min: 58, max: 130, def: 80 },
  hip:       { label: 'Hips',       unit: 'cm', kind: 'girth', region: 'hip',   min: 74, max: 140, def: 98 },
  bust:      { label: 'Bust projection', unit: '%', kind: 'bulge', min: 60, max: 175, def: 100, fmt: pct },
  glutes:    { label: 'Glutes (butt)',   unit: '%', kind: 'bulge', min: 60, max: 185, def: 100, fmt: pct },
  thighs:    { label: 'Thighs',     unit: '%', kind: 'scale', min: 72, max: 150, def: 100, fmt: pct },
  shoulders: { label: 'Shoulders',  unit: '%', kind: 'scale', min: 80, max: 132, def: 100, fmt: pct },
  build:     { label: 'Build',      unit: '%', kind: 'scale', min: 82, max: 126, def: 100, fmt: buildLabel },
};

// Ordered, grouped layout for the UI.
export const PARAM_GROUPS = [
  { group: 'Proportions', ids: ['height', 'build'] },
  { group: 'Upper body',  ids: ['chest', 'bust', 'shoulders'] },
  { group: 'Lower body',  ids: ['waist', 'hip', 'glutes', 'thighs'] },
];

export const PARAM_IDS = Object.keys(PARAM_META);

// Body-shape presets, expressed RELATIVE to the model's natural measurements
// (multipliers for girth, absolute % for bulges) so they adapt to any model.
export const SHAPES = {
  hourglass: { label: 'Hourglass', chest: 1.02, waist: 0.82, hip: 1.06, bust: 128, glutes: 122 },
  pear:      { label: 'Pear',      chest: 0.95, waist: 0.90, hip: 1.16, bust: 100, glutes: 140 },
  inverted:  { label: 'Inverted',  chest: 1.12, waist: 0.95, hip: 0.90, bust: 110, glutes: 92 },
  rectangle: { label: 'Rectangle', chest: 1.00, waist: 1.00, hip: 1.00, bust: 96,  glutes: 100 },
  apple:     { label: 'Apple',     chest: 1.12, waist: 1.18, hip: 1.00, bust: 118, glutes: 104 },
  athletic:  { label: 'Athletic',  chest: 1.08, waist: 0.90, hip: 1.00, bust: 100, glutes: 116 },
};

/** Merge static param metadata with model-calibrated ranges for girth/height. */
export function paramRanges(cal) {
  const out = {};
  for (const id in PARAM_META) {
    const m = PARAM_META[id];
    if (cal && m.kind === 'girth' && cal[m.region]) {
      const c = cal[m.region];
      out[id] = { ...m, min: c.min, max: c.max, def: c.def };
    } else if (cal && id === 'height' && cal.height) {
      out[id] = { ...m, ...cal.height };
    } else {
      out[id] = { ...m };
    }
  }
  return out;
}

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

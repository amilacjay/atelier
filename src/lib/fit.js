import { SIZE_ORDER } from '../data/catalog';

// Regions each garment type is graded on.
const REGIONS = {
  top: ['chest'], jacket: ['chest'], blazer: ['chest'],
  dress: ['chest', 'waist', 'hip'],
  skirt: ['waist', 'hip'], pants: ['waist', 'hip'],
};

/**
 * Compare a garment size against the body measurements and return a verdict,
 * per-region ease, a 0-100 score and the recommended size.
 */
export function fitFor(outfit, size, body) {
  if (!outfit) return null;
  const regions = REGIONS[outfit.type] || ['chest'];
  const sz = outfit.sizes[size];
  const per = {};
  let sum = 0;
  regions.forEach((rg) => { const e = sz[rg] - body[rg]; per[rg] = e; sum += e; });
  const avg = sum / regions.length;

  let verdict, color;
  if (avg < -3)      { verdict = 'Too tight';  color = 'var(--bad)'; }
  else if (avg < 2)  { verdict = 'Snug';       color = 'var(--warn)'; }
  else if (avg < 8)  { verdict = 'Perfect fit';color = 'var(--good)'; }
  else if (avg < 14) { verdict = 'Relaxed';    color = 'var(--warn)'; }
  else               { verdict = 'Too loose';  color = 'var(--bad)'; }

  // Recommend the size whose average ease is closest to a comfortable +5cm.
  let rec = size, best = Infinity;
  SIZE_ORDER.forEach((s2) => {
    let ss = 0;
    regions.forEach((rg) => { ss += outfit.sizes[s2][rg] - body[rg]; });
    const a = ss / regions.length;
    if (Math.abs(a - 5) < best) { best = Math.abs(a - 5); rec = s2; }
  });

  const score = Math.max(0, Math.min(100, 100 - Math.abs(avg - 5) * 7));
  return { per, avg, verdict, color, rec, score, regions };
}

export const easeLabel = (e) =>
  e == null ? '—'
    : `${e < -3 ? 'tight' : e < 2 ? 'snug' : e < 8 ? 'good' : e < 14 ? 'loose' : 'baggy'} (${e > 0 ? '+' : ''}${Math.round(e)}cm)`;

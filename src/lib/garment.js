import * as THREE from 'three';

const cyl = (rt, rb, h, mat) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 32, 1, true), mat);
  m.castShadow = true;
  return m;
};
const cap = (rad, len, mat) => {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 6, 16), mat);
  m.castShadow = true;
  return m;
};

/**
 * Build a procedural garment that wraps the parametric body. The body axis is
 * at the origin, so garments are constructed around (0,0). Region radii come
 * from the body metrics and scale with the user's measurements; size ease comes
 * from the garment's size chart.
 */
export function buildGarment(outfit, size, b, M) {
  const grp = new THREE.Group();
  if (!outfit || !M) return grp;

  const torso = new THREE.Group();
  torso.scale.z = 0.76;
  grp.add(torso);

  const mat = new THREE.MeshStandardMaterial({
    color: outfit.color, roughness: 0.5, metalness: 0.04, side: THREE.DoubleSide,
  });

  const wH = 1.70 * (b.height / 170);
  const ease = (nom, base) => Math.max(0.004, (nom - base) / 100 / (2 * Math.PI));
  const sz = outfit.sizes[size];
  const nat = (r, f) => (M.cal && M.cal[r] ? M.cal[r].natural : f);
  // baseR is the body's display half-width (m); scale it by how the user's
  // measurement compares to the model's natural one, then add the size ease.
  const cR = M.baseR.chest * (b.chest / nat('chest', 96)) + ease(sz.chest || b.chest, b.chest);
  const wR = M.baseR.waist * (b.waist / nat('waist', 80)) + ease(sz.waist, b.waist);
  const hR = M.baseR.hip   * (b.hip   / nat('hip', 98))   + ease(sz.hip, b.hip);

  const Y = {
    ankle: 0.06 * wH, knee: 0.28 * wH, hip: 0.50 * wH,
    waist: 0.61 * wH, chest: 0.74 * wH, shoulder: 0.82 * wH,
  };
  const tube = (yt, yb, rt, rb) => {
    const c = cyl(rt, rb, yt - yb, mat);
    c.position.y = (yt + yb) / 2;
    torso.add(c);
  };
  const t = outfit.type;

  if (t === 'top' || t === 'jacket' || t === 'blazer') {
    tube(Y.chest + 0.02, Y.waist, cR, wR);
    tube(Y.waist, Y.hip, wR, hR * 0.98);
    const band = cyl(cR, cR * 0.9, 0.05, mat); band.position.y = Y.chest + 0.04; torso.add(band);
    [-1, 1].forEach((s) => {
      const sl = cap(cR * 0.30, 0.10, mat);
      sl.position.set(s * (cR + 0.02), Y.shoulder - 0.04, 0);
      sl.rotation.z = s * 0.5;
      grp.add(sl);
    });
  } else if (t === 'dress') {
    tube(Y.chest + 0.02, Y.waist, cR, wR);
    tube(Y.waist, Y.hip, wR, hR);
    tube(Y.hip, Y.knee + 0.04, hR, hR * 1.6); // flared skirt
    const band = cyl(cR, cR * 0.85, 0.04, mat); band.position.y = Y.chest + 0.03; torso.add(band);
  } else if (t === 'skirt') {
    tube(Y.waist, Y.hip, wR, hR);
    tube(Y.hip, Y.knee + 0.02, hR, hR * 1.12);
  } else if (t === 'pants') {
    tube(Y.waist, Y.hip, wR, hR);
    const legR = hR * 0.52, lx = hR * 0.46;
    [-1, 1].forEach((s) => {
      const up = cap(legR, (Y.hip - Y.knee) * 0.9, mat);
      up.position.set(s * lx, (Y.hip + Y.knee) / 2, 0); grp.add(up);
      const lo = cap(legR * 0.78, (Y.knee - Y.ankle), mat);
      lo.position.set(s * lx, (Y.knee + Y.ankle) / 2, 0); grp.add(lo);
    });
  }

  return grp;
}

/** Free the geometries/materials of a garment group built above. */
export function disposeGarment(grp) {
  if (!grp) return;
  grp.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
}

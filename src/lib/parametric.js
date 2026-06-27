import * as THREE from 'three';

export const SKIN = 0xe7b59a;

/** Map a Mixamo bone name to how strongly it belongs to each body region. */
function boneRegion(name) {
  const n = name.toLowerCase();
  const chest    = /spine2/.test(n) ? 1 : /spine1/.test(n) ? 0.5 : /shoulder/.test(n) ? 0.3 : 0;
  const waist    = /spine$/.test(n) ? 1 : /spine1/.test(n) ? 0.6 : /hips/.test(n) ? 0.25 : 0;
  const hip      = /hips/.test(n) ? 1 : /upleg/.test(n) ? 0.45 : 0;
  const thigh    = /upleg/.test(n) ? 1 : (/leg/.test(n) && !/upleg/.test(n)) ? 0.35 : 0;
  const shoulder = /shoulder/.test(n) ? 1 : /spine2/.test(n) ? 0.25 : 0;
  let build = 0;
  if (/hips|spine|upleg|leg|arm|forearm|shoulder/.test(n) &&
      !/hand|thumb|index|middle|ring|pinky|toe|head|neck|eye/.test(n)) build = 1;
  return { chest, waist, hip, thigh, shoulder, build };
}

/** Uniform set shared between the JS side and the injected vertex shader. */
export function newUniforms() {
  return {
    uChest: { value: 1 }, uWaist: { value: 1 }, uHip: { value: 1 },
    uBuild: { value: 1 }, uThigh: { value: 1 }, uShoulder: { value: 1 },
    uBust: { value: 1 }, uGlutes: { value: 1 }, uHeight: { value: 1 },
    uBustAmt: { value: 0.08 }, uGluteAmt: { value: 0.09 },
    uMinUp: { value: 0 },
    uCenter: { value: new THREE.Vector3() },
    uUp:    { value: new THREE.Vector3(0, 1, 0) },
    uWidth: { value: new THREE.Vector3(1, 0, 0) },
    uDepth: { value: new THREE.Vector3(0, 0, 1) }, // forward
  };
}

/** Push the current body parameters into the shader uniforms (uses calibration). */
export function applyParams(U, b, cal) {
  const nat = (r, fallback) => (cal && cal[r] ? cal[r].natural : fallback);
  U.uHeight.value   = b.height / (cal && cal.height ? cal.height.def : 170);
  U.uChest.value    = b.chest / nat('chest', 96);
  U.uWaist.value    = b.waist / nat('waist', 80);
  U.uHip.value      = b.hip / nat('hip', 98);
  U.uBuild.value    = (b.build ?? 100) / 100;
  U.uBust.value     = (b.bust ?? 100) / 100;
  U.uGlutes.value   = (b.glutes ?? 100) / 100;
  U.uThigh.value    = (b.thighs ?? 100) / 100;
  U.uShoulder.value = (b.shoulders ?? 100) / 100;
}

// Ramanujan ellipse perimeter — turns a region's half-width/half-depth into a
// real circumference (used to label sliders in cm).
function ellipsePerimeter(a, b) {
  if (a <= 0 || b <= 0) return 0;
  const h = ((a - b) * (a - b)) / ((a + b) * (a + b));
  return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
}

// Inject girth + bulge + height deformation into a material's vertex shader.
// Works in the model's own axes (up/width/depth) so it is orientation-agnostic.
function injectDeformation(mat, U) {
  mat.onBeforeCompile = (sh) => {
    for (const k in U) sh.uniforms[k] = U[k];
    sh.vertexShader =
      'attribute float aChest;attribute float aWaist;attribute float aHip;attribute float aBuild;' +
      'attribute float aThigh;attribute float aShoulder;attribute float aBust;attribute float aGlutes;\n' +
      'uniform float uChest;uniform float uWaist;uniform float uHip;uniform float uBuild;' +
      'uniform float uThigh;uniform float uShoulder;uniform float uBust;uniform float uGlutes;' +
      'uniform float uHeight;uniform float uBustAmt;uniform float uGluteAmt;uniform float uMinUp;' +
      'uniform vec3 uCenter;uniform vec3 uUp;uniform vec3 uWidth;uniform vec3 uDepth;\n' +
      sh.vertexShader;
    sh.vertexShader = sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n' +
      'vec3 C=transformed-uCenter;\n' +
      'float wd=dot(C,uWidth); float dp=dot(C,uDepth);\n' +
      'float g=1.0+(uChest-1.0)*aChest+(uWaist-1.0)*aWaist+(uHip-1.0)*aHip+(uBuild-1.0)*aBuild+(uThigh-1.0)*aThigh;\n' +
      'float wdN=wd*g*(1.0+(uShoulder-1.0)*aShoulder);\n' +
      'float dpN=dp*g+(uBust-1.0)*aBust*uBustAmt-(uGlutes-1.0)*aGlutes*uGluteAmt;\n' +
      'transformed+=uWidth*(wdN-wd)+uDepth*(dpN-dp);\n' +
      'float up=dot(transformed,uUp);\n' +
      'transformed+=uUp*(((up-uMinUp)*uHeight+uMinUp)-up);'
    );
  };
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smoothBand = (y, c, w) => Math.exp(-((y - c) / w) * ((y - c) / w));
const comp = (x, y, z, a) => (a === 0 ? x : a === 1 ? y : z);

/**
 * Prepare a (cloned) GLB for the viewer. Frames any model correctly and, when a
 * compatible rig is present, enables orientation-independent parametric
 * deformation calibrated to THIS mesh.
 */
export function setupParametric(root, U) {
  root.updateMatrixWorld(true);

  const allMeshes = [], skinned = [];
  root.traverse((o) => {
    if (o.isMesh && o.geometry?.attributes?.position) {
      allMeshes.push(o);
      if (o.isSkinnedMesh) skinned.push(o);
    }
  });

  if (allMeshes.length === 0) {
    return { s0: 1, cx: 0, cz: 0, rawMin: 0, rawMax: 1.7, H: 1.7,
      baseR: { chest: 0.15, waist: 0.13, hip: 0.18 }, parametric: false, cal: null,
      info: { meshes: 0, skinned: 0, bones: 0, reason: 'no meshes in file' } };
  }

  const bones = skinned[0]?.skeleton?.bones?.map((b) => b.name) || [];
  const hasSpine = bones.some((n) => /spine|hips/i.test(n));
  const hasWeights = skinned.some((m) => m.geometry.attributes.skinWeight);
  const parametric = skinned.length > 0 && hasSpine && hasWeights;

  // ---------- NON-PARAMETRIC: frame any model from world bounds ----------
  if (!parametric) {
    const v = new THREE.Vector3();
    let mnY = Infinity, mxY = -Infinity, sx = 0, sz = 0, cnt = 0;
    for (const m of allMeshes) {
      const p = m.geometry.attributes.position, mw = m.matrixWorld;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(mw);
        if (v.y < mnY) mnY = v.y; if (v.y > mxY) mxY = v.y;
        sx += v.x; sz += v.z; cnt++;
      }
    }
    const cx = sx / cnt, cz = sz / cnt, H = Math.max(1e-4, mxY - mnY), s0 = 1.70 / H;
    const band = (frac) => {
      const yC = mnY + frac * H, tol = 0.06 * H; let w = 0;
      for (const m of allMeshes) {
        const p = m.geometry.attributes.position, mw = m.matrixWorld;
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(mw);
          if (Math.abs(v.y - yC) < tol) { const dx = Math.abs(v.x - cx); if (dx > w) w = dx; }
        }
      }
      return w;
    };
    allMeshes.forEach((m) => { m.castShadow = true; });
    return { s0, cx, cz, rawMin: mnY, rawMax: mxY, H,
      baseR: { chest: (band(0.72) || 0.2 * H) * s0, waist: (band(0.60) || 0.17 * H) * s0, hip: (band(0.50) || 0.24 * H) * s0 },
      parametric: false, cal: null,
      info: { meshes: allMeshes.length, skinned: skinned.length, bones: bones.length,
        reason: skinned.length === 0 ? 'no skinned mesh (model is not rigged)'
          : !hasWeights ? 'skinned mesh has no skin weights' : 'unrecognised bone names' } };
  }

  // ---------- PARAMETRIC ----------
  // 1) Detect up / width / depth axes from local extents (handles Y-up & Z-up).
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const m of skinned) {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (x < lo[0]) lo[0] = x; if (x > hi[0]) hi[0] = x;
      if (y < lo[1]) lo[1] = y; if (y > hi[1]) hi[1] = y;
      if (z < lo[2]) lo[2] = z; if (z > hi[2]) hi[2] = z;
    }
  }
  const ext = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
  const upAxis = (ext[0] >= ext[1] && ext[0] >= ext[2]) ? 0 : (ext[1] >= ext[2] ? 1 : 2);
  const restA = [0, 1, 2].filter((a) => a !== upAxis);
  const depthAxis = ext[restA[0]] <= ext[restA[1]] ? restA[0] : restA[1];
  const widthAxis = restA[0] === depthAxis ? restA[1] : restA[0];
  const axisVec = (a) => new THREE.Vector3(a === 0 ? 1 : 0, a === 1 ? 1 : 0, a === 2 ? 1 : 0);
  const upV = axisVec(upAxis), widthV = axisVec(widthAxis), depthV = axisVec(depthAxis);
  const upExtent = Math.max(1e-4, ext[upAxis]);

  // 2) Pass A — skin-weight masks, weighted centre, up-bounds, region landmarks.
  let lMinUp = Infinity, lMaxUp = -Infinity;
  let cX = 0, cY = 0, cZ = 0, cW = 0;
  let chestUpS = 0, chestUpW = 0, hipUpS = 0, hipUpW = 0;
  const meshData = [];
  for (const m of skinned) {
    const g = m.geometry, pos = g.attributes.position;
    const si = g.attributes.skinIndex, swt = g.attributes.skinWeight;
    const bn = m.skeleton.bones, n = pos.count;
    const aC = new Float32Array(n), aW = new Float32Array(n), aH = new Float32Array(n);
    const aB = new Float32Array(n), aT = new Float32Array(n), aS = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let c = 0, w = 0, h = 0, b = 0, t = 0, s = 0;
      for (let k = 0; k < 4; k++) {
        const bi = si.getComponent(i, k), wt = swt.getComponent(i, k);
        if (wt <= 0) continue;
        const r = boneRegion(bn[bi]?.name || '');
        c += wt * r.chest; w += wt * r.waist; h += wt * r.hip;
        b += wt * r.build; t += wt * r.thigh; s += wt * r.shoulder;
      }
      aC[i] = clamp01(c); aW[i] = clamp01(w); aH[i] = clamp01(h);
      aB[i] = clamp01(b); aT[i] = clamp01(t); aS[i] = clamp01(s);
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const uc = comp(x, y, z, upAxis);
      if (uc < lMinUp) lMinUp = uc; if (uc > lMaxUp) lMaxUp = uc;
      const wg = aW[i] + aH[i]; cX += x * wg; cY += y * wg; cZ += z * wg; cW += wg;
      chestUpS += uc * aC[i]; chestUpW += aC[i]; hipUpS += uc * aH[i]; hipUpW += aH[i];
    }
    g.setAttribute('aChest', new THREE.BufferAttribute(aC, 1));
    g.setAttribute('aWaist', new THREE.BufferAttribute(aW, 1));
    g.setAttribute('aHip', new THREE.BufferAttribute(aH, 1));
    g.setAttribute('aBuild', new THREE.BufferAttribute(aB, 1));
    g.setAttribute('aThigh', new THREE.BufferAttribute(aT, 1));
    g.setAttribute('aShoulder', new THREE.BufferAttribute(aS, 1));
    meshData.push({ m, aC, aW, aH });
  }
  const center = new THREE.Vector3(cW ? cX / cW : 0, cW ? cY / cW : 0, cW ? cZ / cW : 0);
  const centerW = comp(center.x, center.y, center.z, widthAxis);
  const centerD = comp(center.x, center.y, center.z, depthAxis);
  const chestUp = chestUpW ? chestUpS / chestUpW : lMinUp + 0.72 * upExtent;
  const hipUp = hipUpW ? hipUpS / hipUpW : lMinUp + 0.50 * upExtent;

  // 3) Forward direction — feet/toes lead forward at the bottom of the model.
  let fwdS = 0, fwdN = 0;
  for (const md of meshData) {
    const pos = md.m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const uc = comp(pos.getX(i), pos.getY(i), pos.getZ(i), upAxis);
      if (uc < lMinUp + 0.12 * upExtent) { fwdS += comp(pos.getX(i), pos.getY(i), pos.getZ(i), depthAxis) - centerD; fwdN++; }
    }
  }
  const sign = (fwdS / (fwdN || 1)) >= 0 ? 1 : -1;
  depthV.multiplyScalar(sign); // depthV now points forward

  // 4) Pass B — region sizes (width/depth) + bust/glutes positional masks.
  const dThresh = 0.03 * upExtent;
  let Wc = 0, Ww = 0, Wh = 0, cF = 0, cB = 0, wF = 0, wB = 0, hF = 0, hB = 0;
  for (const md of meshData) {
    const { m, aC, aW, aH } = md;
    const pos = m.geometry.attributes.position, n = pos.count;
    const aBust = new Float32Array(n), aGlut = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const uc = comp(x, y, z, upAxis);
      const wd = Math.abs(comp(x, y, z, widthAxis) - centerW);
      const dpF = (comp(x, y, z, depthAxis) - centerD) * sign; // + = forward
      if (aC[i] > 0.4) { if (wd > Wc) Wc = wd; if (dpF > cF) cF = dpF; if (-dpF > cB) cB = -dpF; }
      if (aW[i] > 0.4) { if (wd > Ww) Ww = wd; if (dpF > wF) wF = dpF; if (-dpF > wB) wB = -dpF; }
      if (aH[i] > 0.4) { if (wd > Wh) Wh = wd; if (dpF > hF) hF = dpF; if (-dpF > hB) hB = -dpF; }
      const sideC = clamp01(1.0 - wd / (0.95 * (Wc || 0.18)));
      aBust[i] = smoothBand(uc, chestUp, 0.085 * upExtent) * clamp01(dpF / dThresh) * sideC;
      const sideH = clamp01(1.0 - wd / (1.05 * (Wh || 0.22)));
      aGlut[i] = smoothBand(uc, hipUp - 0.02 * upExtent, 0.09 * upExtent) * clamp01(-dpF / dThresh) * sideH;
    }
    m.geometry.setAttribute('aBust', new THREE.BufferAttribute(aBust, 1));
    m.geometry.setAttribute('aGlutes', new THREE.BufferAttribute(aGlut, 1));
  }

  // 5) Calibration (cm) — proportions from the mesh, average anchored to ~91 cm.
  const fCm = 1.70 / upExtent;
  const cm = (halfW, depth) => ellipsePerimeter(halfW * fCm, depth * fCm) * 100;
  let rc = cm(Wc, (cF + cB) / 2) || 96, rw = cm(Ww, (wF + wB) / 2) || 80, rh = cm(Wh, (hF + hB) / 2) || 98;
  const kf = 91 / (((rc + rw + rh) / 3) || 91);
  rc = Math.round(rc * kf); rw = Math.round(rw * kf); rh = Math.round(rh * kf);
  const BOUND = { chest: [74, 130], waist: [58, 130], hip: [74, 140] };
  const mk = (val, b) => ({ natural: val, def: val, min: Math.max(b[0], Math.round(val * 0.72)), max: Math.min(b[1], Math.round(val * 1.42)) });
  const cal = {
    chest: mk(rc, BOUND.chest), waist: mk(rw, BOUND.waist), hip: mk(rh, BOUND.hip),
    height: { def: 170, min: 150, max: 200 },
  };

  // 6) Uniforms (axes + magnitudes in local space, scaled to the model).
  U.uMinUp.value = lMinUp;
  U.uCenter.value.copy(center);
  U.uUp.value.copy(upV); U.uWidth.value.copy(widthV); U.uDepth.value.copy(depthV);
  U.uBustAmt.value = Math.max(0.02 * upExtent, cF) * 1.2;
  U.uGluteAmt.value = Math.max(0.02 * upExtent, hB) * 1.5;

  // 7) Inject deformation (preserve textures), then relax into an A-pose.
  skinned.forEach((m) => {
    if (Array.isArray(m.material)) return;
    const mat = m.material?.clone?.() || new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.62 });
    if (!mat.map) mat.color = new THREE.Color(SKIN);
    injectDeformation(mat, U);
    mat.needsUpdate = true;
    m.material = mat;
    m.castShadow = true;
  });
  root.traverse((o) => {
    if (!o.isBone) return;
    if (o.name.endsWith('LeftArm'))      o.rotation.z = -1.12;
    if (o.name.endsWith('RightArm'))     o.rotation.z = 1.12;
    if (o.name.endsWith('LeftForeArm'))  o.rotation.z = -0.12;
    if (o.name.endsWith('RightForeArm')) o.rotation.z = 0.12;
  });

  // 8) Frame from TRUE skinned world bounds (correct for any rig orientation).
  root.updateMatrixWorld(true);
  const tv = new THREE.Vector3();
  let wMin = Infinity, wMax = -Infinity, wsx = 0, wsz = 0, wn = 0;
  for (const m of skinned) {
    if (m.skeleton?.update) m.skeleton.update();
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      tv.fromBufferAttribute(p, i);
      if (m.applyBoneTransform) m.applyBoneTransform(i, tv);
      tv.applyMatrix4(m.matrixWorld);
      if (tv.y < wMin) wMin = tv.y; if (tv.y > wMax) wMax = tv.y;
      wsx += tv.x; wsz += tv.z; wn++;
    }
  }
  const worldH = Math.max(1e-4, wMax - wMin), s0 = 1.70 / worldH;

  return { s0, cx: wsx / wn, cz: wsz / wn, rawMin: wMin, rawMax: wMax, H: worldH,
    baseR: { chest: Wc * fCm, waist: Ww * fCm, hip: Wh * fCm }, parametric: true, cal,
    info: { meshes: allMeshes.length, skinned: skinned.length, bones: bones.length } };
}

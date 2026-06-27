import { useMemo, useEffect, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { setupParametric, newUniforms, applyParams } from '../lib/parametric';
import { buildGarment, disposeGarment } from '../lib/garment';
import { paramRanges } from '../lib/params';
import { useStore } from '../store';

const MODEL_URL = '/models/Xbot1.glb'; // lightweight bundled rigged Mixamo humanoid (public/models/)

/**
 * A complete figure: the parametric body (deformed GLB) plus the garment.
 * Each instance clones the cached GLTF so multiple viewers (e.g. Compare) are
 * independent.
 */
export default function Figure({ body, outfit, size, spin = false, rotateYDeg = null }) {
  if (typeof window !== 'undefined') window.__figRender = (window.__figRender || 0) + 1;
  const { scene } = useGLTF(MODEL_URL);
  if (typeof window !== 'undefined') window.__figGotScene = !!scene;

  // Clone + prepare the mesh once per Figure instance.
  const { root, U, metrics } = useMemo(() => {
    const clone = skeletonClone(scene);
    const uniforms = newUniforms();
    try {
      const m = setupParametric(clone, uniforms);
      return { root: clone, U: uniforms, metrics: m };
    } catch (e) {
      console.error('[FitOn] setupParametric failed:', e);
      return { root: clone, U: uniforms, metrics: {
        s0: 1, cx: 0, cz: 0, rawMin: 0, rawMax: 1.7, H: 1.7,
        baseR: { chest: 0.15, waist: 0.13, hip: 0.18 }, parametric: false, cal: null,
        info: { meshes: 0, skinned: 0, bones: 0, reason: 'setup error: ' + (e?.message || e) } } };
    }
  }, [scene]);

  const setRanges = useStore((s) => s.setRanges);

  // One-time diagnostic + publish model-calibrated slider ranges to the store.
  useEffect(() => {
    const i = metrics.info;
    if (metrics.parametric) {
      console.info(`[FitOn] model loaded — ${i.meshes} mesh(es), ${i.skinned} skinned, ${i.bones} bones · parametric ON`,
        '\n[FitOn] calibrated:', metrics.cal);
      setRanges(paramRanges(metrics.cal));
    } else {
      console.warn(`[FitOn] model loaded but parametric is OFF (${i.reason}). ` +
        `The body will display but won't reshape. It needs a skinned/rigged humanoid with Mixamo-style bones.`);
    }
  }, [metrics, setRanges]);

  // Update the deformation whenever measurements change.
  useEffect(() => { applyParams(U, body, metrics.cal); }, [U, body, metrics]);

  // Rebuild the garment when the outfit, size or body changes.
  const garment = useMemo(
    () => buildGarment(outfit, size, body, metrics),
    [outfit, size, body, metrics],
  );
  useEffect(() => () => disposeGarment(garment), [garment]);

  // Orientation: auto-spin, or ease toward an explicit turntable angle.
  const spinRef = useRef();
  useFrame((_, dt) => {
    const g = spinRef.current;
    if (!g) return;
    if (spin) { g.rotation.y += dt * 0.6; return; }
    if (rotateYDeg != null) {
      const target = (rotateYDeg * Math.PI) / 180;
      g.rotation.y += (target - g.rotation.y) * Math.min(1, dt * 8);
    }
  });

  const { s0, cx, cz, rawMin } = metrics;

  return (
    <group ref={spinRef}>
      <group scale={s0} position={[-cx * s0, -rawMin * s0, -cz * s0]}>
        <primitive object={root} />
      </group>
      <primitive object={garment} />
    </group>
  );
}

useGLTF.preload(MODEL_URL);

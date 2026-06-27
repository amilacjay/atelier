import { Suspense, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import Figure from './Figure';
import { useStore } from '../store';

/** Lights + floor shared by every viewer. */
function Stage() {
  return (
    <>
      <hemisphereLight args={[0xcfd8ff, 0x202028, 0.85]} />
      <directionalLight
        castShadow position={[2, 4, 3]} intensity={2.0}
        shadow-mapSize-width={1024} shadow-mapSize-height={1024}
        shadow-camera-top={3} shadow-camera-bottom={-1}
        shadow-camera-left={-2} shadow-camera-right={2}
      />
      <directionalLight position={[-3, 2, -2]} intensity={0.7} color={0x6c8cff} />
      <directionalLight position={[0, 2, 4]} intensity={0.5} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[3, 48]} />
        <meshStandardMaterial color={0x14171f} roughness={1} />
      </mesh>
      <polarGridHelper args={[2.6, 8, 6, 48, 0x2a2f3a, 0x2a2f3a]} position={[0, 0.001, 0]} />
    </>
  );
}

/** Registers an imperative snapshot/reset/zoom API into the store (main viewer only). */
function ApiBridge() {
  const { gl, camera, controls, scene, invalidate } = useThree();
  const setApi = useStore((s) => s.setApi);
  useEffect(() => {
    if (import.meta.env.DEV) window.__three = { gl, scene, camera, invalidate };
  }, [gl, scene, camera, invalidate]);
  useEffect(() => {
    if (!controls) return;
    setApi({
      snapshot: () => gl.domElement.toDataURL('image/png'),
      reset: () => { camera.position.set(0, 1.0, 3.2); controls.target.set(0, 0.9, 0); controls.update(); },
      zoom: (f) => { camera.position.multiplyScalar(f); controls.update(); },
    });
    return () => setApi(null);
  }, [gl, camera, controls, setApi]);
  return null;
}

export default function Viewer({ body, outfit, size, spin = false, rotateYDeg = null, registerApi = false }) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 1.0, 3.2], fov: 38, near: 0.05, far: 50 }}
      gl={{ preserveDrawingBuffer: true, antialias: true, alpha: true }}
      style={{ width: '100%', height: '100%' }}
    >
      <Stage />
      <Suspense fallback={null}>
        <Figure body={body} outfit={outfit} size={size} spin={spin} rotateYDeg={rotateYDeg} />
      </Suspense>
      <OrbitControls
        makeDefault enableDamping
        minDistance={0.8} maxDistance={7}
        target={[0, 0.9, 0]}
      />
      {registerApi && <ApiBridge />}
    </Canvas>
  );
}

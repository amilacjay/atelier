# FitOn — Virtual Try-On (React + Three.js)

A virtual try-on prototype with a **realistic, parametric 3D body** rendered in the
browser. Built with **React + Vite + react-three-fiber** (Three.js). The body is a
real rigged humanoid GLB that is reshaped at runtime from the user's measurements
via a GPU vertex-shader deformation.

## Run

```bash
npm install
npm run dev
```

Open the printed URL (default http://localhost:4321). Everything runs locally —
a lightweight rigged body is bundled at `public/models/Xbot1.glb` (the default
`MODEL_URL` in `src/three/Figure.jsx`), so it works offline right after clone.
Higher-detail models (`Xbot.glb`, etc.) are not committed; drop one into
`public/models/` and point `MODEL_URL` at it to use it.

## Build

```bash
npm run build      # outputs to dist/
npm run preview    # serve the production build
```

## How the parametric body works

1. `src/three/Figure.jsx` clones the GLB humanoid (`SkeletonUtils.clone`) so each
   viewer instance is independent.
2. `src/lib/parametric.js` tags every vertex with chest / waist / hip / build
   region weights derived from the mesh's **skin weights**, then injects girth +
   height deformation into each skinned mesh's vertex shader (`onBeforeCompile`).
   Sliders update shader uniforms — no mesh rebuild needed.
3. `src/lib/garment.js` builds procedural garments sized from the body metrics and
   the selected size's chart, wrapped around the body.
4. `src/lib/fit.js` grades the chosen size against the body and recommends a size.

## Swapping the body model

Replace `public/models/Xbot.glb` and update `MODEL_URL` in
`src/three/Figure.jsx`. Any rigged humanoid GLB works; if it uses Mixamo bone
names (`mixamorigSpine2`, `mixamorigHips`, …) the region mapping works as-is —
otherwise adjust `boneRegion()` in `src/lib/parametric.js`.

## Project structure

```
public/models/Xbot.glb     bundled 3D body
src/
  data/catalog.js          body shapes + vendor / outfit catalog
  lib/parametric.js        skin-weight region masks + vertex-shader deformation
  lib/garment.js           procedural garments
  lib/fit.js               size-fit engine
  three/Figure.jsx         body + garment for one viewer
  three/Viewer.jsx         react-three-fiber canvas, lights, controls
  components/              Header, BodyBuilder, StorePanel, Toolbar, Closet, Compare
  store.js                 zustand app state
  App.jsx / main.jsx
```

## Notes / production path

- The body model (Adobe Mixamo "Xbot", bundled via three.js examples) is fine for
  a prototype. For production use a properly licensed base mesh, or a parametric
  human such as **SMPL-X**, or a **MakeHuman/MPFB** export with morph targets.
- Skin uses a flat material and garments are fitted shells. Production wants
  textured skin and real cloth simulation.
- Auth, payments and "build from photos" are mocked.

import { create } from 'zustand';
import { VENDORS } from './data/catalog';
import { PARAM_META, clamp } from './lib/params';

const load = (k, d) => {
  try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; }
  catch { return d; }
};

const DEFAULT_BODY = {
  height: 170, chest: 96, waist: 80, hip: 98,
  build: 100, bust: 100, glutes: 100, thighs: 100, shoulders: 100,
  shape: 'hourglass',
};

const applyTheme = (t) => {
  try { document.documentElement.setAttribute('data-theme', t); } catch { /* SSR */ }
};

export const useStore = create((set, get) => ({
  loggedIn: false,
  login: () => set({ loggedIn: true }),

  pro: false,
  togglePro: () => set((s) => ({ pro: !s.pro })),

  // Theme (dark / light) — drives the [data-theme] attribute + CSS tokens.
  theme: load('fiton_theme', 'dark'),
  applyTheme: () => applyTheme(get().theme),
  toggleTheme: () => set((s) => {
    const theme = s.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('fiton_theme', JSON.stringify(theme));
    applyTheme(theme);
    return { theme };
  }),

  // Active screen: studio | avatar | market | compare | closet
  screen: 'studio',
  setScreen: (screen) => set({ screen }),

  // Studio turntable orientation (degrees) + named view.
  rotate: 165,
  setRotate: (rotate) => set({ rotate }),
  view: 'front',
  setView: (view) => set({ view, rotate: view === 'front' ? 165 : view === 'side' ? 75 : 345 }),

  // Avatar wizard step (1..4).
  wStep: 1,
  setWStep: (wStep) => set({ wStep }),
  nextStep: () => set((s) => (s.wStep < 4 ? { wStep: s.wStep + 1 } : { screen: 'studio', wStep: 1 })),
  backStep: () => set((s) => ({ wStep: Math.max(1, s.wStep - 1) })),

  // Closet view + collection filter.
  closetView: 'grid',
  setClosetView: (closetView) => set({ closetView }),
  collection: 'All',
  setCollection: (collection) => set({ collection }),

  body: { ...DEFAULT_BODY, ...load('fiton_body', {}) },
  setBody: (partial) => set((s) => ({ body: { ...s.body, ...partial } })),
  setShape: (key, dims) => set((s) => ({ body: { ...s.body, shape: key, ...dims } })),
  saveBody: () => localStorage.setItem('fiton_body', JSON.stringify(get().body)),

  // Calibrated slider ranges, published by the viewer once the model loads.
  ranges: null,
  calibrated: false,
  setRanges: (ranges) => set((s) => {
    if (s.calibrated) return { ranges };           // calibrate once per session
    const hadSaved = !!localStorage.getItem('fiton_body');
    const body = { ...s.body };
    for (const id in ranges) {
      const r = ranges[id];
      // Without a saved body, snap girth/height to the model's natural defaults;
      // otherwise keep the user's value, just clamped into the valid range.
      if (!hadSaved && (PARAM_META[id]?.kind === 'girth' || id === 'height')) body[id] = r.def;
      else body[id] = clamp(body[id] ?? r.def, r.min, r.max);
    }
    return { ranges, body, calibrated: true };
  }),
  resetBody: () => set((s) => {
    const r = s.ranges; if (!r) return {};
    const body = { ...s.body };
    for (const id in r) body[id] = r[id].def;
    return { body };
  }),

  vendor: VENDORS[0].id,
  setVendor: (v) => set({ vendor: v }),

  outfit: { ...VENDORS[0].outfits[0], vendor: VENDORS[0].name },
  setOutfit: (o) => set({ outfit: o }),

  size: 'M',
  setSize: (z) => set({ size: z }),

  spin: false,
  toggleSpin: () => set((s) => ({ spin: !s.spin })),

  closet: load('fiton_closet', []),
  addToCloset: (item) => set((s) => {
    const closet = [item, ...s.closet];
    localStorage.setItem('fiton_closet', JSON.stringify(closet));
    return { closet };
  }),

  api: null,
  setApi: (api) => set({ api }),

  toast: null,
  showToast: (msg) => {
    set({ toast: msg });
    clearTimeout(get()._toastT);
    const _toastT = setTimeout(() => set({ toast: null }), 2200);
    set({ _toastT });
  },
}));

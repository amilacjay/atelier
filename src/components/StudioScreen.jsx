import { useStore } from '../store';
import { SIZE_ORDER, allOutfits } from '../data/catalog';
import { fitFor, easeLabel } from '../lib/fit';
import { tile } from '../lib/ui';
import Viewer from '../three/Viewer';

const CAROUSEL = allOutfits().slice(0, 6);

const DESC = {
  top:    'A wardrobe essential cut to fall clean across the shoulders and skim the body.',
  dress:  'A fluid silhouette engineered to move with you and flatter every proportion.',
  jacket: 'Structured outerwear with a sculpted shoulder and a confident longline drape.',
  pants:  'A tailored leg with a considered rise — refined enough to dress up or down.',
  skirt:  'A precise, body-skimming cut finished with an elegant, elongating line.',
};

const rating = (o) => (o ? (4.5 + ((o.name.length % 5) * 0.1)).toFixed(1) : '—');
const reviews = (o) => (o ? 80 + ((o.price * 7) % 320) : 0);

const VIEWS = [
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'back', label: 'Back' },
];

function DetailPanel() {
  const { outfit, size, setSize, body, api, addToCloset, setScreen, pro, showToast } = useStore();
  const fit = fitFor(outfit, size, body);

  if (!outfit) {
    return (
      <aside className="detail-panel">
        <div className="empty">No outfit on.<br />Pick a look from the Marketplace.</div>
        <button className="btn-primary" onClick={() => setScreen('market')}>Browse Marketplace</button>
      </aside>
    );
  }

  const buy = () => {
    const img = api ? api.snapshot() : '';
    addToCloset({
      name: outfit.name, vendor: outfit.vendor, brand: outfit.vendor, type: outfit.type,
      coll: 'Casual', size, price: outfit.price, color: outfit.color, img,
      date: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    });
    showToast(`Purchased ${outfit.name} (${size}) → added to closet`);
  };
  const compare = () => {
    if (!pro) { showToast('🔒 Compare is a premium feature — upgrade to unlock'); return; }
    setScreen('compare');
  };
  const cycleSize = () => {
    const i = SIZE_ORDER.indexOf(size);
    setSize(SIZE_ORDER[(i + 1) % SIZE_ORDER.length]);
  };

  return (
    <aside className="detail-panel">
      <div className="detail-hero" style={{ background: tile(outfit.color) }}>
        <div className="code">PRODUCT · {outfit.id.toUpperCase()}</div>
      </div>

      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="detail-brand">{outfit.vendor}</span>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>
            ★ {rating(outfit)} <span style={{ color: 'var(--faint)' }}>({reviews(outfit)})</span>
          </span>
        </div>
        <h2 className="detail-name">{outfit.name}</h2>
        <div className="detail-price">${outfit.price}</div>
        <p className="detail-desc">{DESC[outfit.type] || DESC.top}</p>
      </div>

      <div>
        <div className="label-row">
          <span className="k">Select Size</span>
          <span className="a">Size guide ›</span>
        </div>
        <div className="size-row">
          {SIZE_ORDER.map((sz) => (
            <button
              key={sz}
              className={'size-btn' + (size === sz ? ' active' : '') + (fit && fit.rec === sz ? ' rec' : '')}
              onClick={() => setSize(sz)}
            >{sz}</button>
          ))}
        </div>
      </div>

      <div className="fit-card">
        <div className="row">
          <span>Overall fit</span>
          <span className="verdict" style={{ color: fit ? fit.color : 'var(--muted)' }}>{fit ? fit.verdict : '—'}</span>
        </div>
        <div className="bar"><i style={{ width: (fit ? fit.score : 0) + '%', background: fit ? fit.color : 'var(--border2)' }} /></div>
        <div className="row"><span>Chest</span><span>{fit && fit.regions.includes('chest') ? easeLabel(fit.per.chest) : '—'}</span></div>
        <div className="row"><span>Waist</span><span>{fit && fit.regions.includes('waist') ? easeLabel(fit.per.waist) : '—'}</span></div>
        <div className="row"><span>Hips</span><span>{fit && fit.regions.includes('hip') ? easeLabel(fit.per.hip) : '—'}</span></div>
        <div className="row" style={{ marginTop: 6 }}>
          <span>Recommended</span>
          <b style={{ color: 'var(--accent)' }}>{fit ? fit.rec + (fit.rec !== size ? ' · try this' : '') : '—'}</b>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        <button className="btn-primary" onClick={buy}>Purchase · ${outfit.price}</button>
        <div style={{ display: 'flex', gap: 9 }}>
          <button className="btn-ghost" style={{ flex: 1 }} onClick={() => showToast('Saved to your looks ♡')}>♡ Save Look</button>
          <button className="btn-ghost" style={{ flex: 1 }} onClick={compare}>⇆ Compare</button>
        </div>
        <button className="btn-dashed" onClick={cycleSize}>Try Another Size</button>
      </div>
    </aside>
  );
}

export default function StudioScreen() {
  const { body, outfit, size, spin, rotate, setRotate, view, setView, setOutfit, api } = useStore();
  const fit = fitFor(outfit, size, body);

  return (
    <div className="studio">
      <section className="studio-main">
        <div className="viewer-card">
          <div className="view-chips">
            {VIEWS.map((v) => (
              <button key={v.id} className={'view-chip' + (view === v.id ? ' active' : '')} onClick={() => setView(v.id)}>
                {v.label}
              </button>
            ))}
          </div>

          {fit && (
            <div className="fit-badge">
              <span className="dot" />
              <span className="txt">{fit.verdict.toUpperCase()} · {Math.round(fit.score)}%</span>
            </div>
          )}

          <div className="viewer-canvas">
            <Viewer body={body} outfit={outfit} size={size} spin={spin} rotateYDeg={rotate} registerApi />
          </div>

          {outfit && (
            <div className="garment-chip">
              <span className="sw" style={{ background: outfit.color }} />
              <span style={{ fontSize: 11, fontWeight: 600 }}>{outfit.name}</span>
              <span style={{ fontSize: 11, color: 'var(--muted)' }}>· Size {size}</span>
            </div>
          )}

          <div className="zoom-col">
            <button onClick={() => api?.zoom(0.85)}>+</button>
            <button onClick={() => api?.zoom(1.18)}>−</button>
          </div>

          <div className="rotate-dock">
            <span style={{ fontSize: 14, color: 'var(--muted)' }}>↺</span>
            <input type="range" min="0" max="360" value={rotate} onChange={(e) => setRotate(+e.target.value)} style={{ flex: 1 }} />
            <span style={{ fontSize: 14, color: 'var(--muted)' }}>↻</span>
            <span className="deg">{rotate}°</span>
          </div>
        </div>

        <div className="carousel-wrap">
          <div className="carousel-head">
            <span className="lbl">Recently Viewed</span>
            <span style={{ fontSize: 11, color: 'var(--faint)' }}>{CAROUSEL.length} looks</span>
          </div>
          <div className="carousel">
            {CAROUSEL.map((o, i) => (
              <button key={i} className="carousel-card" onClick={() => setOutfit({ ...o })}>
                <div className="img" style={{ background: tile(o.color) }} />
                <div className="meta">
                  <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '.04em' }}>{o.vendor}</div>
                  <div style={{ fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{o.name}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      <DetailPanel />
    </div>
  );
}

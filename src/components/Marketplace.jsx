import { useState } from 'react';
import { useStore } from '../store';
import { VENDORS, allOutfits } from '../data/catalog';
import { tile } from '../lib/ui';

const ALL = allOutfits();
const rating = (o) => (4.5 + ((o.name.length % 5) * 0.1)).toFixed(1);

const CATS = [
  { label: 'All', types: null },
  { label: 'Tops', types: ['top', 'jacket', 'blazer'] },
  { label: 'Dresses', types: ['dress'] },
  { label: 'Bottoms', types: ['pants', 'skirt'] },
];

const FILTERS = [
  { name: 'Style', opts: ['Minimal', 'Editorial', 'Street', 'Formal'] },
  { name: 'Color', opts: ['Noir', 'Camel', 'Ivory', 'Olive'] },
  { name: 'Price', opts: ['< $80', '$80–150', '$150+'] },
];

export default function Marketplace() {
  const { setOutfit, setScreen, showToast } = useStore();
  const [brand, setBrand] = useState('All');
  const [cat, setCat] = useState('All');

  const catDef = CATS.find((c) => c.label === cat);
  const products = ALL.filter((o) =>
    (brand === 'All' || o.vendor === brand) &&
    (!catDef.types || catDef.types.includes(o.type)),
  );

  const tryOn = (o) => { setOutfit({ ...o }); setScreen('studio'); showToast(`Trying on ${o.name} ✦`); };

  return (
    <div className="market">
      <aside className="market-filters">
        <span className="crumb" style={{ color: 'var(--muted)' }}>Filters</span>

        <div className="filter-group">
          <div className="nm">Brand</div>
          <div className="filter-opts">
            {['All', ...VENDORS.map((v) => v.name)].map((b) => (
              <button key={b} className={'filter-opt' + (brand === b ? ' active' : '')} onClick={() => setBrand(b)}>{b}</button>
            ))}
          </div>
        </div>

        {FILTERS.map((f) => (
          <div className="filter-group" key={f.name}>
            <div className="nm">{f.name}</div>
            <div className="filter-opts">
              {f.opts.map((o) => <button key={o} className="filter-opt">{o}</button>)}
            </div>
          </div>
        ))}
      </aside>

      <section className="market-main">
        <div className="market-bar">
          <div className="search-box"><span>⌕</span><span>Search outfits, brands, styles…</span></div>
          <div style={{ display: 'flex', gap: 8 }}>
            {CATS.map((c) => (
              <button key={c.label} className={'cat-btn' + (cat === c.label ? ' active' : '')} onClick={() => setCat(c.label)}>{c.label}</button>
            ))}
          </div>
        </div>

        <div className="product-grid">
          {products.map((o, i) => (
            <div className="product-card" key={i}>
              <div className="img" style={{ background: tile(o.color) }}>
                <span className="tag">{o.type.toUpperCase()}</span>
                <button className="heart" onClick={() => showToast('Saved to your looks ♡')}>♡</button>
              </div>
              <div className="body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="brand">{o.vendor}</span>
                  <span style={{ fontSize: 11, color: 'var(--muted)' }}>★ {rating(o)}</span>
                </div>
                <div className="nm">{o.name}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 9 }}>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>${o.price}</span>
                  <span style={{ fontSize: 10, color: 'var(--faint)' }}>S–XXL</span>
                </div>
                <button className="try" onClick={() => tryOn(o)}>Try On ✦</button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

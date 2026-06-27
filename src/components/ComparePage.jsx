import { useState } from 'react';
import { useStore } from '../store';
import { allOutfits } from '../data/catalog';
import { fitFor } from '../lib/fit';
import Viewer from '../three/Viewer';

const OUTFITS = allOutfits();
const rating = (o) => (o ? (4.5 + ((o.name.length % 5) * 0.1)).toFixed(1) : '—');

function ComparePane({ tag, initial, rotate, win, onChoose }) {
  const body = useStore((s) => s.body);
  const [idx, setIdx] = useState(initial);
  const outfit = idx < 0 ? null : OUTFITS[idx];
  const fit = fitFor(outfit, 'M', body);

  return (
    <div className={'compare-pane' + (win ? ' win' : '')}>
      <div className="tag">{tag}</div>
      <div className="canvas">
        <Viewer body={body} outfit={outfit} size="M" rotateYDeg={rotate} />
      </div>
      <div className="foot">
        <select
          value={idx}
          onChange={(e) => setIdx(+e.target.value)}
          style={{ width: '100%', background: 'var(--panel2)', color: 'var(--text)', border: '1px solid var(--border2)', padding: 9, borderRadius: 10, marginBottom: 12 }}
        >
          <option value={-1}>— No outfit (bare body) —</option>
          {OUTFITS.map((o, i) => (
            <option key={i} value={i}>{o.vendor} — {o.name} (${o.price})</option>
          ))}
        </select>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div className="brand" style={{ fontSize: 10, letterSpacing: '.12em', textTransform: 'uppercase', color: 'var(--accent)', fontWeight: 600 }}>
              {outfit ? outfit.vendor : '—'}
            </div>
            <div className="serif" style={{ fontSize: 21, marginTop: 3 }}>{outfit ? outfit.name : 'Bare Body'}</div>
          </div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{outfit ? '$' + outfit.price : ''}</div>
        </div>
        <div className="metrics">
          <div><div className="k">Fit</div><div className="v" style={{ color: fit ? fit.color : 'var(--muted)' }}>{fit ? fit.verdict : '—'}</div></div>
          <div><div className="k">Size</div><div className="v">M</div></div>
          <div><div className="k">Rating</div><div className="v">★ {rating(outfit)}</div></div>
        </div>
        <button className={'choose' + (win ? ' win' : '')} onClick={onChoose}>{win ? '✓ Winner' : 'Choose This'}</button>
      </div>
    </div>
  );
}

export default function ComparePage() {
  const { rotate, setRotate, showToast } = useStore();
  const [side, setSide] = useState('A');

  return (
    <div className="compare">
      <div className="compare-head">
        <span className="tag-premium">PREMIUM</span>
        <span style={{ fontSize: 13, color: 'var(--muted)' }}>Synchronized rotation · same avatar · two vendors</span>
      </div>

      <div className="compare-sides">
        <ComparePane tag="OUTFIT A" initial={0} rotate={rotate} win={side === 'A'} onChoose={() => setSide('A')} />
        <ComparePane tag="OUTFIT B" initial={1} rotate={rotate} win={side === 'B'} onChoose={() => setSide('B')} />
      </div>

      <div className="compare-foot">
        <span style={{ fontSize: 14, color: 'var(--muted)' }}>↺</span>
        <input type="range" min="0" max="360" value={rotate} onChange={(e) => setRotate(+e.target.value)} style={{ flex: 1 }} />
        <span className="mono" style={{ fontSize: 11, color: 'var(--accent)', width: 42 }}>{rotate}°</span>
        <button className="btn-ghost" style={{ padding: '0 18px' }} onClick={() => showToast('Comparison saved')}>Save Comparison</button>
        <button className="btn-sm" onClick={() => showToast('Share link copied ↗')}>Share ↗</button>
      </div>
    </div>
  );
}

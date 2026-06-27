import { useStore } from '../store';
import { tile } from '../lib/ui';

const COLLECTIONS = ['All', 'Casual', 'Formal', 'Business', 'Party', 'Sports'];

const bg = (c) => (c.img ? `center/cover url(${c.img})` : tile(c.color || '#8a7a55'));

export default function ClosetPage() {
  const { closet, closetView, setClosetView, collection, setCollection, setOutfit, setScreen, showToast } = useStore();

  const items = closet.filter((c) => collection === 'All' || (c.coll || 'Casual') === collection);

  const wearAgain = (c) => {
    if (c.id && c.type) setOutfit({ ...c });
    setScreen('studio');
    showToast(`Wearing ${c.name} again`);
  };

  return (
    <div className="closet">
      <div className="closet-head">
        {COLLECTIONS.map((cl) => (
          <button key={cl} className={'chip' + (collection === cl ? ' active' : '')} onClick={() => setCollection(cl)}>{cl}</button>
        ))}
        <div style={{ flex: 1 }} />
        <div className="viewtoggle">
          <button className={closetView === 'grid' ? 'active' : ''} onClick={() => setClosetView('grid')}>▦</button>
          <button className={closetView === 'list' ? 'active' : ''} onClick={() => setClosetView('list')}>≣</button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="empty">Your closet is empty.<br />Try something on and hit “Purchase”.</div>
      ) : closetView === 'grid' ? (
        <div className="closet-grid">
          {items.map((c, i) => (
            <div className="closet-card" key={i}>
              <div className="img" style={{ background: bg(c) }}>
                <span className="coll">{c.coll || 'Casual'}</span>
              </div>
              <div className="body">
                <div className="brand">{c.brand || c.vendor}</div>
                <div className="nm">{c.name}</div>
                <div className="date">Purchased {c.date}</div>
                <div className="acts">
                  <button className="wear" onClick={() => wearAgain(c)}>Wear Again</button>
                  <button className="fav">♡</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="closet-list">
          {items.map((c, i) => (
            <div className="closet-row" key={i}>
              <div className="thumb" style={{ background: bg(c) }} />
              <div style={{ flex: 1 }}>
                <div className="brand" style={{ fontSize: 10, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--accent)', fontWeight: 600 }}>{c.brand || c.vendor}</div>
                <div className="serif" style={{ fontSize: 18 }}>{c.name}</div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', width: 140 }}>{(c.coll || 'Casual')} · {c.date}</div>
              <button className="btn-ghost" style={{ height: 38, padding: '0 18px' }} onClick={() => wearAgain(c)}>Wear Again</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

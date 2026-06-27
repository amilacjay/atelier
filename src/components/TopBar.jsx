import { useStore } from '../store';
import { SCREEN_TITLES } from '../lib/ui';

export default function TopBar() {
  const { screen, outfit, api, pro, togglePro, showToast } = useStore();
  const [crumb, fallback] = SCREEN_TITLES[screen] || SCREEN_TITLES.studio;
  const title = screen === 'studio' ? (outfit ? outfit.name : 'Bare Body') : fallback;

  const snap = () => {
    if (!api) return;
    const a = document.createElement('a');
    a.href = api.snapshot();
    a.download = 'atelier-look.png';
    a.click();
    showToast('Snapshot saved ◎');
  };
  const share = async () => {
    if (!api) return;
    const data = api.snapshot();
    if (navigator.share) {
      try {
        const blob = await (await fetch(data)).blob();
        await navigator.share({ files: [new File([blob], 'look.png', { type: 'image/png' })], title: 'My Atelier look' });
      } catch { /* cancelled */ }
    } else {
      navigator.clipboard?.writeText('My Atelier look — ' + (outfit ? outfit.name : 'body'));
      showToast('Share link copied ↗');
    }
  };
  const fullscreen = () => {
    const el = document.querySelector('.viewer-card') || document.documentElement;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  };

  const tools = [
    { icon: '◎', label: 'Snapshot', on: snap },
    { icon: '↗', label: 'Share', on: share },
    { icon: '⛶', label: 'Fullscreen', on: fullscreen },
    { icon: '↺', label: 'Reset view', on: () => api?.reset() },
  ];

  return (
    <header className="topbar">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        <span className="crumb">{crumb}</span>
        <span className="ttl">{title}</span>
      </div>
      <div style={{ flex: 1 }} />
      {screen === 'studio' && (
        <>
          <div style={{ display: 'flex', gap: 8 }}>
            {tools.map((t) => (
              <button key={t.label} className="icon-btn" title={t.label} onClick={t.on}>{t.icon}</button>
            ))}
          </div>
          <div className="divider" />
        </>
      )}
      <button
        className="btn-sm"
        onClick={() => { togglePro(); showToast(!pro ? 'Premium unlocked — Compare & cross-store ✦' : 'Back to Free plan'); }}
      >
        {pro ? 'Premium ✓' : 'Upgrade ✦'}
      </button>
    </header>
  );
}

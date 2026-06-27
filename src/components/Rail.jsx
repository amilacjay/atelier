import { useStore } from '../store';
import { NAV } from '../lib/ui';

export default function Rail() {
  const { screen, setScreen, theme, toggleTheme, pro, showToast } = useStore();

  const go = (item) => {
    if (item.pro && !useStore.getState().pro) {
      showToast('🔒 Premium feature — upgrade to unlock');
      return;
    }
    setScreen(item.id);
  };

  return (
    <nav className="rail">
      <div className="rail-logo">A</div>
      <div style={{ height: 26 }} />
      {NAV.map((item) => (
        <button
          key={item.id}
          className={'rail-btn' + (screen === item.id ? ' active' : '')}
          title={item.label}
          onClick={() => go(item)}
        >
          <span className="ico">{item.icon}</span>
          <span className="lbl">{item.short}</span>
        </button>
      ))}
      <div style={{ flex: 1 }} />
      <button className="rail-theme" title="Toggle theme" onClick={toggleTheme}>
        {theme === 'dark' ? '☾' : '☀'}
      </button>
      <div className="rail-user" title={pro ? 'Premium member' : 'Free member'} />
    </nav>
  );
}

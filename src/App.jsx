import { useEffect } from 'react';
import { useStore } from './store';
import Rail from './components/Rail';
import TopBar from './components/TopBar';
import StudioScreen from './components/StudioScreen';
import AvatarWizard from './components/AvatarWizard';
import Marketplace from './components/Marketplace';
import ComparePage from './components/ComparePage';
import ClosetPage from './components/ClosetPage';

function LoginModal() {
  const login = useStore((s) => s.login);
  return (
    <div className="modal">
      <div className="modalbox">
        <div className="brand">
          <div className="mark">A</div>
          <div className="wm">Atelier</div>
        </div>
        <p>Sign in to build your avatar and step into the atelier.</p>
        <input defaultValue="chamikara.amila@gmail.com" />
        <input type="password" defaultValue="••••••••" />
        <button className="btn-primary" onClick={login}>Enter the Atelier ✦</button>
      </div>
    </div>
  );
}

export default function App() {
  const { loggedIn, screen, theme, applyTheme, toast } = useStore();

  // Keep the document theme attribute in sync.
  useEffect(() => { applyTheme(); }, [applyTheme, theme]);

  if (!loggedIn) return <LoginModal />;

  return (
    <div className="app-shell">
      <Rail />
      <main className="main">
        <TopBar />
        <div className="screen-body">
          {screen === 'studio' && <StudioScreen />}
          {screen === 'avatar' && <AvatarWizard />}
          {screen === 'market' && <Marketplace />}
          {screen === 'compare' && <ComparePage />}
          {screen === 'closet' && <ClosetPage />}
        </div>
      </main>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

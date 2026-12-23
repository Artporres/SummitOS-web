import { useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useUserProfileStore } from './store/userProfileStore';
import { TabBar } from './components/TabBar';
import AtlasScreen from './screens/AtlasScreen';
import TrekBriefScreen from './screens/TrekBriefScreen';
import StageViewScreen from './screens/StageViewScreen';
import MyRoutesScreen from './screens/MyRoutesScreen';
import SummitPrepScreen from './screens/SummitPrepScreen';
import ProfileScreen from './screens/ProfileScreen';
import ProfileEditScreen from './screens/ProfileEditScreen';

export default function App() {
  const loadAll = useUserProfileStore((s) => s.loadAll);
  useEffect(() => { loadAll(); }, [loadAll]);

  return (
    <HashRouter>
      <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh' }}>
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <Routes>
            <Route path="/" element={<Navigate to="/atlas" replace />} />
            <Route path="/atlas" element={<AtlasScreen />} />
            <Route path="/route/:routeId" element={<TrekBriefScreen />} />
            <Route path="/route/:routeId/stages" element={<StageViewScreen />} />
            <Route path="/my-routes" element={<MyRoutesScreen />} />
            <Route path="/prep" element={<SummitPrepScreen />} />
            <Route path="/prep/:routeId" element={<SummitPrepScreen />} />
            <Route path="/profile" element={<ProfileScreen />} />
            <Route path="/profile/edit" element={<ProfileEditScreen />} />
          </Routes>
        </div>
        <TabBar />
      </div>
    </HashRouter>
  );
}

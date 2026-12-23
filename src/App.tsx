import { useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { useUserProfileStore } from './store/userProfileStore';
import { TabBar } from './components/TabBar';
import AtlasScreen from './screens/AtlasScreen';
import MyRoutesScreen from './screens/MyRoutesScreen';
import NotFound from './screens/NotFound';
import ProfileScreen from './screens/ProfileScreen';
import ProfileEditScreen from './screens/ProfileEditScreen';
import RouteScreen from './screens/RouteScreen';
import StageScreen from './screens/StageScreen';

export default function App() {
  const loadAll = useUserProfileStore((s) => s.loadAll);
  const isLoading = useUserProfileStore((s) => s.isLoading);
  useEffect(() => { loadAll(); }, [loadAll]);
  // Saved data is read at once; without it every screen would first show its empty version.
  if (isLoading) return null;

  return (
    <HashRouter>
      <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh' }}>
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <Routes>
            <Route path="/" element={<Navigate to="/atlas" replace />} />
            <Route path="/atlas" element={<AtlasScreen />} />
            <Route path="/route/:routeId" element={<RouteScreen section="route" />} />
            <Route path="/route/:routeId/stages" element={<RouteScreen section="stages" />} />
            <Route path="/route/:routeId/stages/:day" element={<StageScreen />} />
            <Route path="/route/:routeId/prep" element={<RouteScreen section="prep" />} />
            <Route path="/my-routes" element={<MyRoutesScreen />} />
            <Route path="/profile" element={<ProfileScreen />} />
            <Route path="/profile/edit" element={<ProfileEditScreen />} />
            {/* Addresses from previous versions */}
            <Route path="/prep" element={<Navigate to="/my-routes" replace />} />
            <Route path="/prep/:routeId" element={<OldPrepAddress />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
        <TabBar />
      </div>
    </HashRouter>
  );
}

function OldPrepAddress() {
  const { routeId } = useParams();
  return <Navigate to={`/route/${routeId}/prep`} replace />;
}

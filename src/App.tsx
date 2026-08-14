import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { DeviceProvider } from './context/DeviceContext';
import Navbar from './components/Navbar';
import SplashScreen from './components/SplashScreen';
import DeviceSelectionScreen, { getDevicePreference, DevicePreference } from './components/DeviceSelectionScreen';
import LandingPage from './pages/LandingPage';
import CinematicAuthPage from './pages/CinematicAuthPage';
import DashboardPage from './pages/DashboardPage';
import MyVideosPage from './pages/MyVideosPage';
import WatchRoomPage from './pages/WatchRoomPage';

function AppLayout() {
  const location = useLocation();
  const isRoom = location.pathname.startsWith('/room/');
  const isAuth = location.pathname === '/auth';

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-100 flex flex-col">
      {!isRoom && !isAuth && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<CinematicAuthPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/my-videos" element={<MyVideosPage />} />
          <Route path="/room/:roomId" element={<WatchRoomPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(() => {
    return !sessionStorage.getItem('watchtogether_splash_shown');
  });

  const [showDeviceSelection, setShowDeviceSelection] = useState(() => {
    // Show device selection only if no saved preference exists
    return getDevicePreference() === null;
  });

  const handleSplashFinish = () => {
    sessionStorage.setItem('watchtogether_splash_shown', 'true');
    setShowSplash(false);
  };

  const handleDeviceSelect = (_device: DevicePreference) => {
    setShowDeviceSelection(false);
  };

  return (
    <AuthProvider>
      {showSplash && <SplashScreen onFinish={handleSplashFinish} duration={2000} />}
      {!showSplash && showDeviceSelection && (
        <DeviceSelectionScreen onSelect={handleDeviceSelect} />
      )}
      <DeviceProvider>
        <BrowserRouter>
          <AppLayout />
        </BrowserRouter>
      </DeviceProvider>
    </AuthProvider>
  );
}


import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { getDevicePreference, DevicePreference } from '../components/DeviceSelectionScreen';

interface DeviceContextType {
  device: DevicePreference;
  isMobile: boolean;
  isDesktop: boolean;
}

const DeviceContext = createContext<DeviceContextType>({
  device: 'desktop',
  isMobile: false,
  isDesktop: true,
});

export function DeviceProvider({ children }: { children: React.ReactNode }) {
  const [device, setDevice] = useState<DevicePreference>(() => {
    return getDevicePreference() || 'desktop';
  });

  // Listen for storage changes (e.g. user changes device pref in another tab)
  useEffect(() => {
    const handler = () => {
      setDevice(getDevicePreference() || 'desktop');
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  const value = useMemo(() => ({
    device,
    isMobile: device === 'mobile',
    isDesktop: device === 'desktop',
  }), [device]);

  return (
    <DeviceContext.Provider value={value}>
      {children}
    </DeviceContext.Provider>
  );
}

export function useDevice() {
  return useContext(DeviceContext);
}

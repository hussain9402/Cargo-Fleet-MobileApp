import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FleetApp } from './src/components/FleetApp';
import { devLog } from './src/utils/devLog';

export default function App() {
  useEffect(() => {
    devLog('App started — dev logs appear in Metro terminal');
  }, []);

  return (
    <SafeAreaProvider>
      <FleetApp />
    </SafeAreaProvider>
  );
}

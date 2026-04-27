import React, { useEffect, useState } from 'react';
import { StatusBar, LogBox } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AppNavigator from './src/navigation/AppNavigator';
import SplashScreen from './src/screens/SplashScreen';
import { setupPlayer, usePlayerEventSync } from './src/services/PlayerService';

LogBox.ignoreLogs(['RCTBridge required', 'Non-serializable values', 'VirtualizedLists should']);

function AppInner() {
  // Keeps Zustand store in sync with TrackPlayer events (auto-advance, play/pause)
  usePlayerEventSync();
  return <AppNavigator />;
}

export default function App() {
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => { setupPlayer(); }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
        {!splashDone
          ? <SplashScreen onFinish={() => setSplashDone(true)} />
          : <AppInner />
        }
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

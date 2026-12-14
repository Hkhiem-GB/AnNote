import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { AppNavigator } from './app/navigation/AppNavigator';
import './App.css';

function App() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let hidden = false;
    const hideNativeSplash = () => {
      if (hidden) return;
      hidden = true;
      SplashScreen.hide({ fadeOutDuration: 150 }).catch(() => {});
    };

    const rafId = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(hideNativeSplash);
    });
    const fallbackTimer = window.setTimeout(hideNativeSplash, 350);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  return <AppNavigator />;
}

export default App;

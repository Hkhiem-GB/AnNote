import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { AnimatePresence } from 'motion/react';
import { settingsRepository } from '../../database/repositories/settingsRepository';
import { BackRegistryProvider } from '../../hooks/BackRegistryProvider';
import { useBackRegistry } from '../../hooks/useBackRegistry';
import { useJournalData } from '../../hooks/useJournalData';
import { useKeyboardOpen } from '../../hooks/useKeyboardOpen';
import type { RouteView, Tab } from '../../types';
import type { ThemeMode } from '../../utils/constants';
import { LoadingView } from '../../components/common/StateViews';
import { AddBottomSheet } from '../../components/layout/AddBottomSheet';
import { BottomNav } from '../../components/layout/BottomNav';
import { FoodBackdrop } from '../../components/layout/FoodBackdrop';
import { SplashOverlay } from '../../components/layout/SplashOverlay';
import { Toast, type ToastMessage } from '../../components/ui/Toast';
import { HomeScreen } from '../../features/home/HomeScreen';

const MapScreen = lazy(() =>
  import('../../features/map/MapScreen').then((m) => ({ default: m.MapScreen })),
);
const GalleryScreen = lazy(() =>
  import('../../features/gallery/GalleryScreen').then((m) => ({ default: m.GalleryScreen })),
);
const SettingsScreen = lazy(() =>
  import('../../features/settings/SettingsScreen').then((m) => ({ default: m.SettingsScreen })),
);
const AboutScreen = lazy(() =>
  import('../../features/settings/AboutScreen').then((m) => ({ default: m.AboutScreen })),
);
const BackupRestoreScreen = lazy(() =>
  import('../../features/settings/BackupRestoreScreen').then((m) => ({
    default: m.BackupRestoreScreen,
  })),
);
const PrivacyPolicyScreen = lazy(() =>
  import('../../features/settings/PrivacyPolicyScreen').then((m) => ({
    default: m.PrivacyPolicyScreen,
  })),
);
const PlaceFormScreen = lazy(() =>
  import('../../features/places/PlaceFormScreen').then((m) => ({ default: m.PlaceFormScreen })),
);
const PlaceDetailScreen = lazy(() =>
  import('../../features/places/PlaceDetailScreen').then((m) => ({ default: m.PlaceDetailScreen })),
);
const DishFormScreen = lazy(() =>
  import('../../features/dishes/DishFormScreen').then((m) => ({ default: m.DishFormScreen })),
);
const DishDetailScreen = lazy(() =>
  import('../../features/dishes/DishDetailScreen').then((m) => ({ default: m.DishDetailScreen })),
);

function getInitialTheme(): ThemeMode {
  try {
    const cached = window.localStorage.getItem('annote_theme');
    if (cached === 'light' || cached === 'dark') {
      return cached;
    }
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function applyThemeToDocument(mode: ThemeMode): void {
  document.documentElement.setAttribute('data-theme', mode);
  try {
    window.localStorage.setItem('annote_theme', mode);
  } catch {
    // ignore
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', mode === 'light' ? '#F5F1EC' : '#141212');
  }
  if (Capacitor.isNativePlatform()) {
    StatusBar.setStyle({ style: mode === 'light' ? Style.Light : Style.Dark }).catch(() => {});
    StatusBar.setBackgroundColor({
      color: mode === 'light' ? '#F5F1EC' : '#141212',
    }).catch(() => {});
  }
}

function NavigatorContent() {
  const journal = useJournalData();
  const backRegistry = useBackRegistry();
  const keyboardOpen = useKeyboardOpen();

  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [minSplashDone, setMinSplashDone] = useState(false);
  const [maxSplashDone, setMaxSplashDone] = useState(false);
  const [stack, setStack] = useState<RouteView[]>([{ name: 'tabs', tab: 'home' }]);
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const currentView = stack[stack.length - 1];
  const activeTab: Tab = currentView.name === 'tabs' ? currentView.tab : 'home';
  const showSplash = !maxSplashDone && (!minSplashDone || (!journal.isReady && !journal.error));

  useEffect(() => {
    const minTimer = window.setTimeout(() => setMinSplashDone(true), 1450);
    const maxTimer = window.setTimeout(() => setMaxSplashDone(true), 3500);
    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, []);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    if (!journal.isReady) return;
    let active = true;
    settingsRepository
      .get('theme')
      .then((saved) => {
        if (!active) return;
        if (saved === 'light' || saved === 'dark') {
          setTheme(saved);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [journal.isReady]);

  const handleChangeTheme = useCallback(async (mode: ThemeMode) => {
    setTheme(mode);
    applyThemeToDocument(mode);
    try {
      await settingsRepository.set('theme', mode);
    } catch {
      // ignore persistence error
    }
  }, []);

  const notify = useCallback((text: string, type: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now();
    setToast({ id, text, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  const bumpData = useCallback(async () => {
    await journal.refresh();
    setRefreshSignal((n) => n + 1);
  }, [journal]);

  const pushView = useCallback((view: RouteView) => {
    if (!Capacitor.isNativePlatform()) {
      window.history.pushState({ annoteGuard: true }, '');
    }
    setStack((prev) => [...prev, view]);
  }, []);

  const replaceTopView = useCallback((view: RouteView) => {
    setStack((prev) => [...prev.slice(0, -1), view]);
  }, []);

  const popView = useCallback(() => {
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  const selectTab = useCallback((tab: Tab) => {
    if (!Capacitor.isNativePlatform() && tab !== 'home') {
      window.history.pushState({ annoteGuard: true }, '');
    }
    setStack([{ name: 'tabs', tab }]);
  }, []);

  // Unified system Back handler (works for Android 3-button, Android gestures, & Web/PWA swipe back)
  const handleSystemBackRef = useRef<() => boolean>(() => false);
  useEffect(() => {
    handleSystemBackRef.current = () => {
      if (backRegistry?.consumeTopOverlay()) {
        return true;
      }
      if (showAddSheet) {
        setShowAddSheet(false);
        return true;
      }
      if (stack.length > 1) {
        popView();
        return true;
      }
      if (currentView.name === 'tabs' && currentView.tab !== 'home') {
        selectTab('home');
        return true;
      }
      return false;
    };
  }, [backRegistry, showAddSheet, stack.length, currentView, popView, selectTab]);

  // Native Android back button & gesture listener (registered once, zero race conditions)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let listenerHandle: { remove: () => Promise<void> } | null = null;
    let disposed = false;

    CapacitorApp.addListener('backButton', () => {
      const handled = handleSystemBackRef.current();
      if (!handled) {
        void CapacitorApp.exitApp();
      }
    }).then((handle) => {
      if (disposed) {
        void handle.remove();
      } else {
        listenerHandle = handle;
      }
    });

    return () => {
      disposed = true;
      void listenerHandle?.remove();
    };
  }, []);

  // Web / PWA / Mobile Browser edge-swipe back support via popstate
  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;

    const onPopState = () => {
      const handled = handleSystemBackRef.current();
      if (handled) {
        // Keep history guard active while still deeper than Home
        window.history.pushState({ annoteGuard: true }, '');
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return (
    <main className={`app-shell ${keyboardOpen ? 'keyboard-open' : ''}`}>
      <FoodBackdrop />

      <AnimatePresence>
        {showSplash && <SplashOverlay key="splash" theme={theme} />}
      </AnimatePresence>

      {currentView.name === 'tabs' ? (
        <>
          <div className="app-content">
            <AnimatePresence mode="wait">
              {currentView.tab === 'home' && (
                <HomeScreen
                  key="home"
                  theme={theme}
                  journal={journal}
                  onOpenPlace={(placeId) => pushView({ name: 'place-detail', placeId })}
                  onCreatePlace={() => pushView({ name: 'place-create' })}
                />
              )}
              {currentView.tab === 'map' && (
                <Suspense key="map" fallback={<LoadingView message="Đang mở bản đồ..." />}>
                  <MapScreen
                    theme={theme}
                    refreshSignal={refreshSignal}
                    onOpenPlace={(placeId) => pushView({ name: 'place-detail', placeId })}
                    onEditPlace={(placeId) => pushView({ name: 'place-edit', placeId })}
                    onNotify={notify}
                  />
                </Suspense>
              )}
              {currentView.tab === 'gallery' && (
                <Suspense key="gallery" fallback={<LoadingView message="Đang mở thư viện..." />}>
                  <GalleryScreen
                    refreshSignal={refreshSignal}
                    onOpenPlace={(placeId) => pushView({ name: 'place-detail', placeId })}
                    onOpenDish={(dishId) => pushView({ name: 'dish-detail', dishId })}
                  />
                </Suspense>
              )}
              {currentView.tab === 'settings' && (
                <Suspense key="settings" fallback={<LoadingView message="Đang mở cài đặt..." />}>
                  <SettingsScreen
                    theme={theme}
                    onChangeTheme={handleChangeTheme}
                    stats={journal.stats}
                    onOpenAbout={() => pushView({ name: 'settings-about' })}
                    onOpenBackupRestore={() => pushView({ name: 'backup-restore' })}
                    onOpenPrivacyPolicy={() => pushView({ name: 'settings-privacy' })}
                    onNotify={notify}
                  />
                </Suspense>
              )}
            </AnimatePresence>
          </div>

          <BottomNav
            activeTab={activeTab}
            hidden={keyboardOpen}
            onSelectTab={selectTab}
            onOpenAdd={() => setShowAddSheet(true)}
          />

          <AddBottomSheet
            isOpen={showAddSheet}
            onClose={() => setShowAddSheet(false)}
            onAddPlace={() => pushView({ name: 'place-create' })}
            onAddDish={() => pushView({ name: 'dish-create' })}
          />
        </>
      ) : (
        <div className="sub-screen-host">
          <Suspense fallback={<LoadingView message="Đang tải màn hình..." />}>
            {currentView.name === 'place-create' && (
              <PlaceFormScreen
                theme={theme}
                categories={journal.categories}
                onBack={popView}
                onSaved={async (savedId) => {
                  await bumpData();
                  notify('Đã lưu quán mới', 'success');
                  replaceTopView({ name: 'place-detail', placeId: savedId });
                }}
                onNotify={notify}
              />
            )}

            {currentView.name === 'place-edit' && (
              <PlaceFormScreen
                placeId={currentView.placeId}
                theme={theme}
                categories={journal.categories}
                onBack={popView}
                onSaved={async () => {
                  await bumpData();
                  notify('Đã cập nhật quán', 'success');
                  popView();
                }}
                onNotify={notify}
              />
            )}

            {currentView.name === 'place-detail' && (
              <PlaceDetailScreen
                placeId={currentView.placeId}
                onBack={popView}
                onEditPlace={(placeId) => pushView({ name: 'place-edit', placeId })}
                onAddDish={(placeId) => pushView({ name: 'dish-create', placeId })}
                onOpenDish={(dishId) => pushView({ name: 'dish-detail', dishId })}
                onEditDish={(dishId) => pushView({ name: 'dish-edit', dishId })}
                onDeleted={bumpData}
                onDataChanged={bumpData}
                onNotify={notify}
              />
            )}

            {currentView.name === 'dish-create' && (
              <DishFormScreen
                initialPlaceId={currentView.placeId}
                onBack={popView}
                onCreatePlaceFirst={() => replaceTopView({ name: 'place-create' })}
                onSaved={async (_dishId, placeId) => {
                  await bumpData();
                  notify('Đã lưu món ăn', 'success');
                  if (currentView.placeId) {
                    popView();
                  } else {
                    replaceTopView({ name: 'place-detail', placeId });
                  }
                }}
                onNotify={notify}
              />
            )}

            {currentView.name === 'dish-edit' && (
              <DishFormScreen
                dishId={currentView.dishId}
                onBack={popView}
                onCreatePlaceFirst={() => replaceTopView({ name: 'place-create' })}
                onSaved={async () => {
                  await bumpData();
                  notify('Đã cập nhật món ăn', 'success');
                  popView();
                }}
                onNotify={notify}
              />
            )}

            {currentView.name === 'dish-detail' && (
              <DishDetailScreen
                dishId={currentView.dishId}
                onBack={popView}
                onEditDish={(dishId) => pushView({ name: 'dish-edit', dishId })}
                onOpenPlace={(placeId) => pushView({ name: 'place-detail', placeId })}
                onDeleted={bumpData}
                onNotify={notify}
              />
            )}

            {currentView.name === 'settings-about' && (
              <AboutScreen theme={theme} onBack={popView} />
            )}

            {currentView.name === 'backup-restore' && (
              <BackupRestoreScreen
                onBack={popView}
                onDataRestored={bumpData}
                onNotify={notify}
              />
            )}

            {currentView.name === 'settings-privacy' && (
              <PrivacyPolicyScreen onBack={popView} />
            )}
          </Suspense>
        </div>
      )}

      <Toast toast={toast} />
    </main>
  );
}

export function AppNavigator() {
  return (
    <BackRegistryProvider>
      <NavigatorContent />
    </BackRegistryProvider>
  );
}

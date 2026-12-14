import { useCallback, useRef, type ReactNode } from 'react';
import { BackRegistryContext } from './backRegistryContext';

interface OverlayEntry {
  id: symbol;
  onDismiss: () => void;
}

export function BackRegistryProvider({ children }: { children: ReactNode }) {
  const overlaysRef = useRef<OverlayEntry[]>([]);

  const registerOverlay = useCallback((onDismiss: () => void) => {
    const id = Symbol('overlay');
    overlaysRef.current = [...overlaysRef.current, { id, onDismiss }];
    return () => {
      overlaysRef.current = overlaysRef.current.filter((entry) => entry.id !== id);
    };
  }, []);

  const consumeTopOverlay = useCallback(() => {
    const top = overlaysRef.current[overlaysRef.current.length - 1];
    if (!top) return false;
    top.onDismiss();
    return true;
  }, []);

  return (
    <BackRegistryContext.Provider value={{ registerOverlay, consumeTopOverlay }}>
      {children}
    </BackRegistryContext.Provider>
  );
}

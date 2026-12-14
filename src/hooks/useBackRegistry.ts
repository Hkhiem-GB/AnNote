import { useContext, useEffect, useRef } from 'react';
import { BackRegistryContext, type BackRegistryContextValue } from './backRegistryContext';

export function useBackRegistry(): BackRegistryContextValue | null {
  return useContext(BackRegistryContext);
}

export function useRegisterBackOverlay(isOpen: boolean, onDismiss: () => void): void {
  const registry = useBackRegistry();
  const dismissRef = useRef(onDismiss);

  useEffect(() => {
    dismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!isOpen || !registry) return;
    return registry.registerOverlay(() => dismissRef.current());
  }, [isOpen, registry]);
}

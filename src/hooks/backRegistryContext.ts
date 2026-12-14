import { createContext } from 'react';

export interface BackRegistryContextValue {
  registerOverlay: (onDismiss: () => void) => () => void;
  consumeTopOverlay: () => boolean;
}

export const BackRegistryContext = createContext<BackRegistryContextValue | null>(null);

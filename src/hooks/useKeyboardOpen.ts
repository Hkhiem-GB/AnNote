import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';
import { Keyboard } from '@capacitor/keyboard';

export function useKeyboardOpen(): boolean {
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    let disposed = false;
    const handles: PluginListenerHandle[] = [];

    if (Capacitor.isNativePlatform()) {
      Promise.all([
        Keyboard.addListener('keyboardWillShow', () => {
          if (!disposed) setKeyboardOpen(true);
        }),
        Keyboard.addListener('keyboardDidShow', () => {
          if (!disposed) setKeyboardOpen(true);
        }),
        Keyboard.addListener('keyboardWillHide', () => {
          if (!disposed) setKeyboardOpen(false);
        }),
        Keyboard.addListener('keyboardDidHide', () => {
          if (!disposed) setKeyboardOpen(false);
        }),
      ])
        .then((added) => {
          if (disposed) {
            added.forEach((h) => void h.remove());
          } else {
            handles.push(...added);
          }
        })
        .catch(() => {});
    }

    let baselineHeight = window.innerHeight;
    const checkViewport = () => {
      const active = document.activeElement;
      const isTextField =
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement;

      if (!isTextField && window.innerHeight > baselineHeight) {
        baselineHeight = window.innerHeight;
      }

      const currentHeight = window.visualViewport?.height ?? window.innerHeight;
      const shrunkBy = baselineHeight - currentHeight;

      if (shrunkBy > 140 && isTextField) {
        setKeyboardOpen(true);
      } else if (!Capacitor.isNativePlatform() && shrunkBy <= 80) {
        setKeyboardOpen(false);
      }
    };

    const viewport = window.visualViewport;
    viewport?.addEventListener('resize', checkViewport);
    window.addEventListener('resize', checkViewport);

    return () => {
      disposed = true;
      handles.forEach((h) => void h.remove());
      viewport?.removeEventListener('resize', checkViewport);
      window.removeEventListener('resize', checkViewport);
    };
  }, []);

  return keyboardOpen;
}

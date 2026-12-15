import { useEffect, useRef } from 'react';
import { useWindowActions, useWindowState } from '@/hooks/useWindowManager';
import { useWindowTransitions } from '@/hooks/useWindowTransitions';

/**
 * Alt+1..9 brings the Nth open window forward, as Turbo Vision's status line
 * advertises; with `onHome`, Alt+0 shows the desktop. Shared by the taskbar and
 * the one-window layout's bar, whichever the theme draws.
 */
export const useWindowHotkeys = (onHome?: () => void) => {
  const { windows } = useWindowState();
  const { focusWindow } = useWindowActions();
  const { restoreWithTransition } = useWindowTransitions();
  const windowsRef = useRef(windows);
  windowsRef.current = windows;
  const homeRef = useRef(onHome);
  homeRef.current = onHome;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const match = /^Digit([0-9])$/.exec(event.code);
      if (!match) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      const index = Number(match[1]);
      if (index === 0) {
        if (!homeRef.current) return;
        event.preventDefault();
        homeRef.current();
        return;
      }
      const window = windowsRef.current[index - 1];
      if (!window) return;
      event.preventDefault();
      if (window.minimized) restoreWithTransition(window);
      else focusWindow(window.id);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [focusWindow, restoreWithTransition]);
};

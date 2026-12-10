import { useCallback, useEffect, useMemo, useRef } from 'react';
import { toast } from '@/lib/toast';
import { useWindowActions, useWindowState, type DesktopWindow } from '@/hooks/useWindowManager';
import { DraggableWindow } from './DraggableWindow';
import { useWindowTransitions } from '@/hooks/useWindowTransitions';
import { DEFAULT_WINDOW_SETTINGS, useUserSettings } from '@/hooks/useUserSettings';
import { useApplicationLauncher } from '@/hooks/useApplicationLauncher';
import { stackOrder } from '@/lib/windowStacks';
import { useTheme } from '@/hooks/useTheme';

export const WindowContainer = () => {
  const { windows, activeWindow, isSessionRestored } = useWindowState();
  const { maximizeWindow, restoreWindow, dissolveStacks } = useWindowActions();
  const { definition } = useTheme();

  // Stacks are a BeOS thing: under any other theme (or a session restored into
  // one) they would still raise and move as a group with nothing to show for it.
  const tabStacking = Boolean(definition.tabStacking);
  useEffect(() => {
    if (!tabStacking && isSessionRestored) dissolveStacks();
  }, [dissolveStacks, isSessionRestored, tabStacking]);
  const { isWindowTransitioning, toggleShadeWithTransition } = useWindowTransitions();
  const { settings, updateSetting } = useUserSettings();
  const openApplication = useApplicationLauncher();
  // Read through a ref so the handler stays stable and memoized windows do not re-render on every setting change.
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Double-click on a title bar: maximize by default, or shade (Config › Desktop).
  // The first time it maximizes, a toast mentions the alternative once.
  const handleTitleDoubleClick = useCallback((window: DesktopWindow) => {
    const prefs = { ...DEFAULT_WINDOW_SETTINGS, ...settingsRef.current.windows };
    if (window.shaded || prefs.titleDoubleClick === 'shade') {
      toggleShadeWithTransition(window);
    } else if (window.maximized) {
      restoreWindow(window.id);
    } else {
      maximizeWindow(window.id);
    }

    if (prefs.titleDoubleClick === 'maximize' && !prefs.shadeHintShown) {
      updateSetting('windows', { ...prefs, shadeHintShown: true });
      toast('Double-clicking can also shade a window', {
        description: 'Roll a window up to its title bar instead of maximizing it.',
        duration: 8000,
        action: {
          label: 'Config',
          onClick: () => openApplication('Config', { props: { initialCategory: 'desktop', focusSetting: 'title-double-click' } }),
        },
      });
    }
  }, [maximizeWindow, openApplication, restoreWindow, toggleShadeWithTransition, updateSetting]);

  // Tab strips: each stack's members in order, as one string so a memoized window re-renders only when its strip changes.
  const stackMembers = useMemo(() => {
    const strips = new Map<string, string>();
    for (const window of windows) {
      if (window.stack && !strips.has(window.stack)) {
        strips.set(window.stack, stackOrder(windows, window.stack).map((member) => member.id).join(','));
      }
    }
    return strips;
  }, [windows]);

  return (
    <div className="window-layer h-full w-full relative">
      {windows.map((window) => (
        <DraggableWindow
          key={window.id}
          window={window}
          isActive={activeWindow === window.id}
          isTransitioning={isWindowTransitioning(window.id)}
          stackMembers={window.stack ? stackMembers.get(window.stack) ?? null : null}
          onTitleDoubleClick={handleTitleDoubleClick}
        />
      ))}
    </div>
  );
};

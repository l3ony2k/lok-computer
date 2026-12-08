import { lazy, Suspense, useRef, useEffect, useState } from 'react';
import { scrollIntoViewWithin } from '@/lib/utils';
import { useWindowActions, useWindowState } from '@/hooks/useWindowManager';
import { CustomIcon } from '@/components/window/CustomIcon';
import { useScrollFade } from '@/hooks/useScrollFade';
import { useWheelScroll } from '@/hooks/useWheelScroll';
import { ContextMenu } from '@/components/menu/ContextMenu';
import { buildWindowMenu } from '@/components/window/windowMenu';
import { useWindowTransitions } from '@/hooks/useWindowTransitions';
import type { DesktopLayout } from '@/lib/theme';
import { useTheme } from '@/hooks/useTheme';
import { OfflineReadout, SearchButton, SystemClock, SystemMenuButton } from './SystemMenu';
import { LayoutGrid } from 'lucide-react';
import { openLauncher } from '@/lib/launcher';

/** The glass theme's refraction (and the Dock's WebGL fallback); only that theme downloads it. */
const GlassEffects = lazy(() => import('@/themes/glass/GlassEffects'));

export const Taskbar = ({ layout = 'lok' }: { layout?: DesktopLayout }) => {
  const { windows, activeWindow } = useWindowState();
  const { focusWindow, maximizeWindow, restoreWindow, closeWindow } = useWindowActions();
  const { minimizeWithTransition, restoreWithTransition, toggleShadeWithTransition } = useWindowTransitions();
  const tasksRef = useRef<HTMLDivElement>(null);
  useScrollFade(tasksRef);
  useWheelScroll(tasksRef);
  const [taskMenu, setTaskMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const isClassic = layout === 'classic';
  const isGlass = useTheme().definition.id === 'glass';

  // The strip scrolls rather than squeezing titles, so keep the active task in view.
  useEffect(() => {
    if (!activeWindow) return;
    scrollIntoViewWithin(
      tasksRef.current?.querySelector<HTMLElement>(`[data-taskbar-window-id="${CSS.escape(activeWindow)}"]`),
      { inline: 'nearest' },
    );
  }, [activeWindow]);

  // Alt+1..9 brings the Nth task forward, as Turbo Vision's status line advertises.
  const windowsRef = useRef(windows);
  windowsRef.current = windows;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const match = /^Digit([1-9])$/.exec(event.code);
      if (!match) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      const window = windowsRef.current[Number(match[1]) - 1];
      if (!window) return;
      event.preventDefault();
      if (window.minimized) restoreWithTransition(window);
      else focusWindow(window.id);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [focusWindow, restoreWithTransition]);

  // Right-click on a task: the same menu as the window's title bar.
  const menuWindow = taskMenu ? windows.find((candidate) => candidate.id === taskMenu.id) : undefined;
  const taskMenuItems = menuWindow ? buildWindowMenu(menuWindow, {
    minimize: () => minimizeWithTransition(menuWindow),
    unminimize: () => restoreWithTransition(menuWindow),
    maximize: () => maximizeWindow(menuWindow.id),
    restore: () => restoreWindow(menuWindow.id),
    toggleShade: () => toggleShadeWithTransition(menuWindow),
    close: () => closeWindow(menuWindow.id),
  }) : [];

  const handleTaskbarClick = (windowId: string) => {
    const window = windows.find((candidate) => candidate.id === windowId);
    if (!window) return;

    if (activeWindow === windowId) {
      minimizeWithTransition(window);
    } else if (window.minimized) {
      restoreWithTransition(window);
    } else {
      focusWindow(windowId);
    }
  };

  return (
    <div
      className="taskbar flex items-center text-sm relative z-[var(--z-taskbar)] select-none"
      data-layout={layout}
      role="toolbar"
      aria-label="Taskbar"
    >
      {isClassic && <SystemMenuButton placement="bottom" />}

      <div
        ref={tasksRef}
        className="taskbar-tasks flex items-center gap-1 whitespace-nowrap h-full overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: 'none' }}
        data-glass-host={isGlass ? '' : undefined}
      >
        {/* The Dock's WebGL glass, where it draws, must be the host's first child. */}
        {isGlass && <Suspense fallback={null}><GlassEffects /></Suspense>}
        {/* A Mac's Dock is never empty: its first item finds and opens apps. */}
        {isGlass && (
          <button type="button" className="taskbar-button dock-apps flex items-center" onClick={() => openLauncher()} aria-label="Apps">
            <LayoutGrid aria-hidden="true" />
            <span>Apps</span>
          </button>
        )}
        {windows.map((window, index) => (
          <button
            key={window.id}
            className="taskbar-button flex items-center"
            data-taskbar-window-id={window.id}
            onClick={() => handleTaskbarClick(window.id)}
            onContextMenu={(event) => {
              event.preventDefault();
              setTaskMenu({ id: window.id, x: event.clientX, y: event.clientY });
            }}
            aria-pressed={activeWindow === window.id}
            // The glass Dock shows the name as a label above the icon instead.
            title={isGlass ? undefined : index < 9 ? `${window.title} (Alt+${index + 1})` : window.title}
          >
            <CustomIcon iconType={window.iconType} className="mr-1 flex-shrink-0 w-4 h-4" />
            <span className="truncate max-w-[150px]">{window.title}</span>
          </button>
        ))}
      </div>

      {isClassic && (
        <div className="taskbar-tray flex items-center">
          <OfflineReadout />
          <SearchButton placement="bottom" />
          <SystemClock placement="bottom" />
        </div>
      )}

      <ContextMenu
        items={taskMenuItems}
        isOpen={taskMenu !== null && menuWindow !== undefined}
        position={taskMenu ?? { x: 0, y: 0 }}
        onClose={() => setTaskMenu(null)}
      />
    </div>
  );
};

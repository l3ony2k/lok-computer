import React, { useEffect, useRef } from 'react';
import { Home } from 'lucide-react';
import { useWindowActions, useWindowState } from '@/hooks/useWindowManager';
import { useWindowTransitions } from '@/hooks/useWindowTransitions';
import { CustomIcon } from '@/components/window/CustomIcon';
import { useScrollFade } from '@/hooks/useScrollFade';
import { useWheelScroll } from '@/hooks/useWheelScroll';
import { scrollIntoViewWithin } from '@/lib/utils';
import { useWindowHotkeys } from '@/hooks/useWindowHotkeys';
import { OfflineReadout, SearchButton, SystemClock, SystemMenuButton } from './SystemMenu';

/**
 * The one-window layout's top bar (Palm, and TUI's menu bar): the system menu,
 * the name of the window on screen, search and the clock. One window shows at
 * a time, so the bar is the app's title bar as much as the desktop's.
 */
export const PalmBar: React.FC = React.memo(() => {
  const { windows, activeWindow } = useWindowState();
  const active = windows.find((window) => window.id === activeWindow && !window.minimized);
  return (
    <div className="app-header palm-bar text-sm flex items-center select-none">
      <div className="app-header-start flex items-center min-w-0">
        <SystemMenuButton placement="top" />
        <span className="palm-bar-title truncate" aria-live="polite">{active?.title ?? 'lok.computer'}</span>
      </div>
      <div className="ml-auto flex items-center gap-2 text-sm select-none">
        <OfflineReadout />
        <SearchButton placement="top" />
        <SystemClock placement="top" />
      </div>
    </div>
  );
});

/**
 * The one-window layout's bottom bar (Palm's tabs, TUI's status line): Home
 * shows the desktop (every window steps aside), one tab per open window brings
 * it to the screen. Tabs carry the taskbar id so minimize animations still have
 * somewhere to fly to. Alt+1..9 picks a tab and Alt+0 goes Home.
 */
export const PalmTabBar: React.FC = () => {
  const { windows, activeWindow } = useWindowState();
  const { focusWindow, minimizeWindow } = useWindowActions();
  const { restoreWithTransition } = useWindowTransitions();
  const onScreen = windows.some((window) => window.id === activeWindow && !window.minimized);
  const tabsRef = useRef<HTMLDivElement>(null);
  useScrollFade(tabsRef);
  useWheelScroll(tabsRef);

  // The strip scrolls rather than squeezing titles, so keep the tab of the window on screen in view.
  useEffect(() => {
    if (!activeWindow) return;
    scrollIntoViewWithin(
      tabsRef.current?.querySelector<HTMLElement>(`[data-taskbar-window-id="${CSS.escape(activeWindow)}"]`),
      { inline: 'nearest' },
    );
  }, [activeWindow]);

  const goHome = () => {
    windows.forEach((window) => {
      if (!window.minimized) minimizeWindow(window.id);
    });
  };
  useWindowHotkeys(goHome);

  return (
    <nav className="palm-tabbar flex items-stretch select-none" aria-label="Open apps">
      <button
        type="button"
        className="palm-tab palm-tab-home"
        aria-pressed={!onScreen}
        data-active={!onScreen || undefined}
        onClick={goHome}
        title="Home (Alt+0)"
      >
        <Home className="w-4 h-4" aria-hidden="true" />
        <span>Home</span>
      </button>
      <div ref={tabsRef} className="palm-tabs flex items-stretch min-w-0 overflow-x-auto [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none' }}>
        {windows.map((window, index) => {
          const current = window.id === activeWindow && !window.minimized;
          return (
            <button
              key={window.id}
              type="button"
              className="palm-tab"
              data-taskbar-window-id={window.id}
              data-active={current || undefined}
              aria-pressed={current}
              onClick={() => {
                if (window.minimized) restoreWithTransition(window);
                else focusWindow(window.id);
              }}
              title={index < 9 ? `${window.title} (Alt+${index + 1})` : window.title}
            >
              <CustomIcon iconType={window.iconType} className="w-4 h-4" />
              <span className="truncate">{window.title}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

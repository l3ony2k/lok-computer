/**
 * The Dock, on LiveGlass: its bend is an SVG filter in `backdrop-filter`, so Chromium's compositor
 * bends the live page behind it (nothing is pictured, nothing goes stale); Safari and Firefox get
 * its frost and lit rim. A Mac's Dock is never empty, so its first item opens the launcher; then a
 * hairline, then one item per window: its app's icon, its window's name a label above it under the
 * pointer or the keyboard's focus (theme.css), a dot under it while its window is open.
 */
import type { CSSProperties } from 'react';
import { LiveGlass } from './liveGlass';
import { CustomIcon } from '@/components/window/CustomIcon';
import { openLauncher } from '@/lib/launcher';
import launchpadIcon from '@/assets/icons/launchpad.png';

export function SvgDock({ windows, activeWindow, onSelect, onMenu, compact, crowded }: {
  windows: readonly { id: string; title: string; iconType?: string; minimized?: boolean }[];
  activeWindow: string | null;
  onSelect: (id: string) => void;
  onMenu: (id: string, x: number, y: number) => void;
  compact: boolean;
  crowded: boolean;
}) {
  const menuAt = (id: string, item: Element) => {
    const rect = item.getBoundingClientRect();
    const dock = item.closest('.glass-dock')?.getBoundingClientRect() ?? rect;
    onMenu(id, rect.left + rect.width / 2, dock.top);
  };
  return (
    <LiveGlass
      role="toolbar"
      aria-label="Dock"
      className="glass-dock glass-dock-svg"
      data-dock-size={compact ? 'compact' : 'regular'}
      data-dock-crowded={crowded || undefined}
      style={{ '--dock-count': windows.length + 1 } as CSSProperties}
    >
      <button type="button" aria-label="Apps" data-dock-label="Apps" data-dock-apps="" className="glass-dock-item" onClick={() => openLauncher()}>
        <img src={launchpadIcon} alt="" aria-hidden="true" draggable={false} className="glass-dock-icon" />
      </button>
      {windows.length > 0 && <span className="glass-dock-rule" aria-hidden="true" />}
      {windows.map((window, index) => (
        <button
          type="button"
          key={window.id}
          aria-label={window.title}
          data-dock-label={window.title}
          className="glass-dock-item"
          data-taskbar-window-id={window.id}
          data-minimized={window.minimized || undefined}
          aria-pressed={activeWindow === window.id}
          aria-keyshortcuts={index < 9 ? `Alt+${index + 1}` : undefined}
          onClick={() => onSelect(window.id)}
          onContextMenu={(event) => {
            event.preventDefault();
            menuAt(window.id, event.currentTarget);
          }}
        >
          <CustomIcon iconType={window.iconType} className="glass-dock-icon" />
        </button>
      ))}
    </LiveGlass>
  );
}

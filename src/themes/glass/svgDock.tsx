/**
 * PROTOTYPE (branch glass-svg-dock): the Dock on glisse's Glass, whose bend is an SVG filter in
 * `backdrop-filter`. Chromium's compositor bends the live page behind it, so nothing is pictured
 * and nothing goes stale; Safari and Firefox get its frost and lit rim. Compared against KitDock,
 * which pictures the page into a WebGL texture. Chosen with `?dock=svg` (kept in localStorage,
 * `?dock=kit` goes back).
 */
import type { CSSProperties } from 'react';
import { Glass } from 'glisse';
import { CustomIcon } from '@/components/window/CustomIcon';
import { openLauncher } from '@/lib/launcher';
import launchpadIcon from '@/assets/icons/launchpad.png';

const KEY = 'lok.glassDock';

export const dockEngine = (): 'svg' | 'kit' => {
  if (typeof window === 'undefined') return 'kit';
  try {
    const asked = new URLSearchParams(window.location.search).get('dock');
    if (asked === 'svg' || asked === 'kit') window.localStorage.setItem(KEY, asked);
    return window.localStorage.getItem(KEY) === 'svg' ? 'svg' : 'kit';
  } catch {
    return 'kit';
  }
};

export function SvgDock({ windows, activeWindow, onSelect, onMenu, compact, crowded, scheme }: {
  windows: readonly { id: string; title: string; iconType?: string; minimized?: boolean }[];
  activeWindow: string | null;
  onSelect: (id: string) => void;
  onMenu: (id: string, x: number, y: number) => void;
  compact: boolean;
  crowded: boolean;
  /** glisse follows the OS unless told: its `data-theme` on a wrapper names lok's own scheme. */
  scheme: 'light' | 'dark';
}) {
  const menuAt = (id: string, item: Element) => {
    const rect = item.getBoundingClientRect();
    const dock = item.closest('.glass-dock')?.getBoundingClientRect() ?? rect;
    onMenu(id, rect.left + rect.width / 2, dock.top);
  };
  // Measurement only: a full-width strip of the same glass over the menu bar's band.
  const bar = typeof window !== 'undefined' && window.localStorage.getItem('lok.glassBarTest') === '1';
  return (
    <div data-theme={scheme} className="contents">
    {bar && <Glass variant="clear" aria-hidden="true" style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 28, borderRadius: 0, pointerEvents: 'none' }} />}
    <Glass
      variant="clear"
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
    </Glass>
    </div>
  );
}

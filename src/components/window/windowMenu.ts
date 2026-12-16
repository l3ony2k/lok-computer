import type { MenuEntry } from '@/components/menu/MenuItems';
import type { DesktopWindow } from '@/hooks/useWindowManager';

export interface WindowMenuActions {
  minimize: () => void;
  /** Bring a minimized window back. */
  unminimize: () => void;
  maximize: () => void;
  /** Leave the maximized state. */
  restore: () => void;
  toggleShade: () => void;
  close: () => void;
  /** Copies the deep link; null when the window has no route. Omit to leave the entry out. */
  share?: (() => void) | null;
  /** Takes a stacked window out of its stack (BeOS). Omit to leave the entry out. */
  detach?: () => void;
}

/** The window menu, shared by the title bar's icon menu, its right-click, and the taskbar. */
export const buildWindowMenu = (
  window: DesktopWindow,
  actions: WindowMenuActions,
  /** One window at a time, each filling the desktop (Palm, TUI): nothing to minimize, maximize or shade. */
  { singleWindow = false }: { singleWindow?: boolean } = {},
): MenuEntry[] => {
  const items: MenuEntry[] = singleWindow ? [] : [
    window.minimized
      ? { label: 'Restore', action: actions.unminimize }
      : { label: 'Minimize', action: actions.minimize },
    window.maximized
      ? { label: 'Restore', action: actions.restore, disabled: window.minimized }
      : { label: 'Maximize', action: actions.maximize },
    { label: 'Shade', checked: Boolean(window.shaded), action: actions.toggleShade },
  ];
  if (actions.detach && window.stack) {
    items.push({ label: 'Detach from stack', action: actions.detach });
  }
  if (actions.share !== undefined) {
    if (items.length) items.push({ type: 'divider' });
    items.push({ label: 'Share Window', disabled: !actions.share, action: actions.share ?? undefined });
  }
  if (items.length) items.push({ type: 'divider' });
  items.push({ label: 'Close', action: actions.close });
  return items;
};

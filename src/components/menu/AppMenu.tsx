import React from 'react';
import { createPortal } from 'react-dom';
import { useDismiss } from '@/hooks/useDismiss';
import { getOverlayRoot } from '@/lib/overlayRoot';
import { MenuList, type MenuEntry } from './MenuItems';
import { useGlassKit } from '@/lib/glassKit';

/** `top` drops from the top bar; `bottom` rises from the taskbar as a start menu. */
export type MenuPlacement = 'top' | 'bottom';

interface AppMenuProps {
  items: MenuEntry[];
  isOpen: boolean;
  placement?: MenuPlacement;
  onClose: () => void;
}

/** The system menu panel: the lok.computer menu in the top bar, the start menu in classic layouts. */
export const AppMenu: React.FC<AppMenuProps> = ({ items, isOpen, placement = 'top', onClose }) => {
  // Glass (a lok layout, so always `top`): the kit's menu, dropping from the menu bar's button.
  const kit = useGlassKit();
  // The scrim below catches outside presses; Escape closes it too.
  useDismiss(isOpen && !kit, onClose);
  if (kit) return <kit.KitMenu items={items} open={isOpen} onClose={onClose} anchor=".system-menu-button" label="lok.computer" keepMounted />;
  if (!isOpen) return null;

  const handleOutsideClick = (event: React.MouseEvent) => {
    if (event.target === event.currentTarget) onClose();
  };

  // Portaled so the taskbar's stacking context cannot trap the menu below windows.
  return createPortal(
    <div
      className="fixed inset-0 z-[var(--z-menu)]"
      onClick={handleOutsideClick}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="menu-surface app-menu-panel min-w-[200px] select-none" data-placement={placement} role="menu">
        {placement === 'bottom' && (
          <div className="app-menu-banner" aria-hidden="true">
            <span>lok<b>.computer</b></span>
          </div>
        )}
        <div className="app-menu-items">
          <MenuList items={items} onClose={onClose} submenuClassName="app-submenu" />
        </div>
      </div>
    </div>,
    getOverlayRoot(),
  );
};

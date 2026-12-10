/**
 * lok's shared controls drawn with Liquid Glass UI (vendored verbatim in ./liquid-glass/, MIT).
 * Loaded lazily by GlassKitProvider (src/lib/glassKit.tsx) while Glass is the theme; the shared
 * primitives in src/components/ui/ hand their props to these adapters.
 *
 * Every kit component sits in a KitRoot: `.lg-kit` is the root kit.css's Tailwind v4
 * utilities are scoped to (scripts/glass-kit-css.mjs), and its `data-theme` is lok's light or
 * dark, which the kit's controls read from the nearest `data-theme` (lok's <html> carries the
 * theme id there, `glass`, which the kit would read as light). Kit classes used in this folder
 * are compiled into kit.css: run `bun run glass:css` after changing them.
 */
import './kit.css';
import { forwardRef, useEffect, useRef, useState, type CSSProperties, type ComponentProps, type ReactNode, type Ref } from 'react';
import { GlassButton } from './liquid-glass/glass-button';
import { GlassTabs } from './liquid-glass/glass-tabs';
import { GlassSelect } from './liquid-glass/glass-select';
import { GlassSearch, type GlassSearchItem, type GlassSearchLayer } from './liquid-glass/glass-search';
import { GlassDialog, GlassDialogClose, GlassDialogContent, GlassDialogDescription, GlassDialogFooter, GlassDialogTitle } from './liquid-glass/glass-dialog';
import { GlassButtonGroup, GlassButtonGroupItem, GlassButtonGroupSeparator } from './liquid-glass/glass-button-group';
import { Checkbox } from './liquid-glass/controls/Checkbox';
import { Switch } from './liquid-glass/controls/Switch';
import { RangeSlider } from './liquid-glass/controls/RangeSlider';
import { useTheme } from '@/hooks/useTheme';
import { Folder, History, LayoutGrid, Power } from 'lucide-react';
import { CustomIcon } from '@/components/window/CustomIcon';
import { openLauncher } from '@/lib/launcher';
import { GlassToaster, toast as kitToast } from './liquid-glass/glass-toast';
import { Menu, MenuContent } from '@ui-sdk/react/menu';
import { GlassCard } from './liquid-glass/glass-card';
import { SURFACE_CARD } from './liquid-glass/glass-popup';
import {
  GlassMenuCheckboxItem, GlassMenuItem, GlassMenuSeparator, GlassMenuShortcut,
  GlassMenuSub, GlassMenuSubContent, GlassMenuSubTrigger,
} from './liquid-glass/glass-menu';
import { isDivider, type MenuEntry } from '@/components/menu/menuModel';
import { setToastBackend, type ToastBackend, type ToastButton } from '@/lib/toast';

export function KitRoot({ children, className }: { children: ReactNode; className?: string }) {
  const { colorScheme } = useTheme();
  return (
    <span className={className ? `lg-kit ${className}` : 'lg-kit contents'} data-theme={colorScheme}>
      {children}
    </span>
  );
}

export { GlassButton } from './liquid-glass/glass-button';
export { GlassTabs } from './liquid-glass/glass-tabs';
export { GlassCard } from './liquid-glass/glass-card';
export { Checkbox as GlassCheckbox } from './liquid-glass/controls/Checkbox';
export { Switch as GlassSwitch } from './liquid-glass/controls/Switch';
export { RangeSlider as GlassRangeSlider } from './liquid-glass/controls/RangeSlider';

/* ---------- adapters: lok's primitive props in, kit components out ---------- */

type ButtonProps = Omit<ComponentProps<'button'>, 'ref'> & {
  size?: 'sm' | 'md' | 'icon';
  active?: boolean;
  variant?: 'default' | 'primary';
};

/**
 * RetroButton: one 32 px glass button (the kit's `sm`, its compact row). Buttons sit on a
 * window's flat panel, where clear glass has nothing to bend and reads as a grey pill, so they
 * are tinted glass (the kit's rule): white in light, a lifted grey in dark, and the primary
 * action Apple's blue. An icon button is round. A toggled button (`active`) keeps its
 * `data-active` for the app's own rules.
 */
export const KitButton = forwardRef(function KitButton(
  { size = 'md', active, variant = 'default', className, children, ...rest }: ButtonProps,
  ref: Ref<HTMLButtonElement>,
) {
  const primary = variant === 'primary';
  const classes = [primary ? 'bg-[#0088ff] text-white' : 'bg-white text-neutral-900 dark:bg-neutral-700 dark:text-white', size === 'icon' && 'w-8 px-0', active && 'font-semibold', className]
    .filter(Boolean)
    .join(' ');
  return (
    <KitRoot>
      <GlassButton
        ref={ref}
        size="sm"
        material="tinted"
        pull={false}
        className={classes}
        data-active={active || undefined}
        data-variant={variant}
        {...(rest as Omit<ComponentProps<typeof GlassButton>, 'ref'>)}
      >
        {children}
      </GlassButton>
    </KitRoot>
  );
});

interface ChoiceOption<T extends string> {
  id: T;
  label: ReactNode;
  icon?: ReactNode;
  title?: string;
  disabled?: boolean;
}

/** Segmented (and TabStrip): a GlassTabs whose selection travels as a lens. */
export function KitTabs<T extends string>({ label, value, options, onChange, className }: {
  label: string;
  value: T;
  options: readonly ChoiceOption<T>[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <KitRoot>
      <GlassTabs<T>
        size="sm"
        aria-label={label}
        value={value}
        options={options.map((option) => ({
          value: option.id,
          label: option.label,
          icon: option.icon,
          'aria-label': option.title ?? (typeof option.label === 'string' ? option.label : undefined),
        }))}
        onValueChange={(next) => { if (!options.find((option) => option.id === next)?.disabled) onChange(next); }}
        className={className}
      />
    </KitRoot>
  );
}

/**
 * ControlGroup: one GlassButtonGroup, tinted like the buttons (white, a lifted grey in dark),
 * 32 px tall like them. Its RetroButtons render as KitGroupItem.
 */
export function KitButtonGroup({ label, className, children }: { label?: string; className?: string; children: ReactNode }) {
  return (
    <KitRoot>
      <GlassButtonGroup size="sm" aria-label={label} className={`bg-white text-neutral-900 dark:bg-neutral-700 dark:text-white ${className ?? ''}`}>
        {children}
      </GlassButtonGroup>
    </KitRoot>
  );
}

/** A RetroButton inside a ControlGroup: the group's item (the kit's items take no ref); its title names an icon-only item. */
export function KitGroupItem({ size: _size, active, variant: _variant, className, children, ...rest }: ButtonProps) {
  return (
    <GlassButtonGroupItem
      className={[active && 'font-semibold', className].filter(Boolean).join(' ')}
      data-active={active || undefined}
      aria-label={rest['aria-label'] ?? rest.title}
      {...rest}
    >
      {children}
    </GlassButtonGroupItem>
  );
}

/**
 * Toggle: the words on the row's leading edge, the kit's Switch (or Checkbox) on its trailing
 * edge. The <label> around both names the control and lets a press on the words flip it.
 */
export function KitToggle({ checked, onChange, kind, disabled, className, children }: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  kind: 'switch' | 'checkbox';
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const { colorScheme } = useTheme();
  const Control = kind === 'switch' ? Switch : Checkbox;
  return (
    <KitRoot>
      <label className={`glass-toggle ${className ?? ''}`} data-kind={kind} data-disabled={disabled || undefined}>
        <span className="glass-toggle-text">{children}</span>
        <Control checked={checked} onChange={onChange} label="" size="sm" color="#0088ff" theme={colorScheme} disabled={disabled} />
      </label>
    </KitRoot>
  );
}

/**
 * RangeInput: the kit's RangeSlider in Apple's blue, filling its row. The kit's slider has no
 * disabled state, so a disabled one is inert and dimmed.
 */
export function KitRange({ value, onChange, min, max, step, disabled, className, label }: {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  className?: string;
  label?: string;
}) {
  const { colorScheme } = useTheme();
  return (
    <KitRoot>
      <span className={`glass-range ${className ?? ''}`} inert={disabled || undefined} data-disabled={disabled || undefined} aria-label={label}>
        <RangeSlider value={value} onChange={onChange} min={min} max={max} step={step} label="" showValue={false} size="sm" color="#0088ff" theme={colorScheme} />
      </span>
    </KitRoot>
  );
}

/**
 * The Dock: one GlassButtonGroup (48 px, the kit's `lg`) floating over the wallpaper, white-tinted
 * (clear in dark mode, bending it). A Mac's Dock is never empty, so its first item opens the launcher; then a
 * hairline, then one item per window. An item is its app's icon; the kit's `reveal` brings the
 * window's name in beside it under the pointer or the keyboard's focus. A dot under an item
 * says its window is open, the front window's dot is stronger.
 */
export function KitDock({ windows, activeWindow, onSelect, onMenu }: {
  windows: readonly { id: string; title: string; iconType?: string; minimized?: boolean }[];
  activeWindow: string | null;
  onSelect: (id: string) => void;
  onMenu: (id: string, x: number, y: number) => void;
}) {
  // macOS's Dock is light frost in light mode and smoked glass in dark: the kit's white tinted
  // glass, and its clear glass, which takes a dark tone on a dark page.
  const { colorScheme } = useTheme();
  return (
    <KitRoot>
      <GlassButtonGroup size="lg" material={colorScheme === 'dark' ? 'clear' : 'tinted'} aria-label="Dock" className="glass-dock text-neutral-900 dark:text-white">
        <GlassButtonGroupItem reveal="Apps" onClick={() => openLauncher()} className="glass-dock-item" data-dock-apps="">
          <LayoutGrid aria-hidden="true" />
        </GlassButtonGroupItem>
        {windows.length > 0 && <GlassButtonGroupSeparator />}
        {windows.map((window, index) => (
          <GlassButtonGroupItem
            key={window.id}
            reveal={window.title}
            className="glass-dock-item"
            data-taskbar-window-id={window.id}
            data-minimized={window.minimized || undefined}
            aria-pressed={activeWindow === window.id}
            aria-keyshortcuts={index < 9 ? `Alt+${index + 1}` : undefined}
            onClick={() => onSelect(window.id)}
            onContextMenu={(event) => {
              event.preventDefault();
              onMenu(window.id, event.clientX, event.clientY);
            }}
          >
            <CustomIcon iconType={window.iconType} className="glass-dock-icon" />
          </GlassButtonGroupItem>
        ))}
      </GlassButtonGroup>
    </KitRoot>
  );
}

const action = (button?: ToastButton) => button && { label: button.label, onAction: () => { button.onClick(); } };
const cancel = (button?: ToastButton) => button && { label: button.label, onCancel: () => { button.onClick(); } };

/** lok's toasts (src/lib/toast.ts) drawn as the kit's glass toasts while this is mounted. */
const kitBackend: ToastBackend = {
  show: (kind, title, options = {}) => {
    const shown = kind === 'default' ? kitToast : kitToast[kind];
    return shown(title, {
      id: options.id === undefined ? undefined : String(options.id),
      description: options.description,
      duration: options.duration,
      action: action(options.action),
      cancel: cancel(options.cancel),
    });
  },
  dismiss: (id) => { kitToast.dismiss(id === undefined ? undefined : String(id)); },
};

/** Glass's toaster: the kit's stack at the top right, under the menu bar, like macOS notifications. */
export function KitToaster() {
  useEffect(() => {
    setToastBackend(kitBackend);
    return () => setToastBackend(null);
  }, []);
  return (
    <KitRoot>
      <GlassToaster side="top" align="end" title="Notifications" className="glass-toaster w-[min(22.5rem,calc(100vw-2rem))]" />
    </KitRoot>
  );
}

/** The kit's menu surface (glass-menu.tsx's SURFACE), on the card its submenus use. */
const MENU_SURFACE = 'overflow-visible! [--list-height:var(--available-height)] min-w-44 rounded-3xl p-1.5 text-[15px] text-neutral-900 outline-none data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900 origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-[ending-style]:duration-100 data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 motion-reduce:scale-100!';

/** The list inside a menu card: it scrolls, without a bar as on a Mac, when taller than the room (the card itself must not). */
const MENU_LIST = 'flex max-h-[calc(var(--list-height,100dvh)-12px)] flex-col overflow-y-auto overscroll-contain [scrollbar-width:none]';

/** lok's menu model as the kit's menu parts. Rows beside a checked row are checkbox rows. */
function KitMenuEntries({ items }: { items: readonly MenuEntry[] }) {
  const choices = items.some((entry) => !isDivider(entry) && entry.checked !== undefined);
  return (
    <>
      {items.map((entry, index) => {
        if (isDivider(entry)) return <GlassMenuSeparator key={`divider-${index}`} />;
        const key = `${index}-${entry.label}`;
        const icon = entry.icon ? <CustomIcon iconType={entry.icon} className="size-4 shrink-0" /> : null;
        if (entry.subItems?.length) {
          return (
            <GlassMenuSub key={key}>
              <GlassMenuSubTrigger disabled={entry.disabled}>{icon}<span className="truncate">{entry.label}</span></GlassMenuSubTrigger>
              <GlassMenuSubContent className="[--list-height:var(--available-height)]">
                {/* Never the card itself (its glass is drawn past its box): a long list scrolls inside it. */}
                <div className={MENU_LIST}>
                  <KitMenuEntries items={entry.subItems} />
                </div>
              </GlassMenuSubContent>
            </GlassMenuSub>
          );
        }
        if (choices) {
          return (
            <GlassMenuCheckboxItem key={key} value={key} label={entry.label} checked={!!entry.checked} disabled={entry.disabled} closeOnSelect onCheckedChange={() => entry.action?.()}>
              {icon}<span className="truncate">{entry.label}</span>
            </GlassMenuCheckboxItem>
          );
        }
        return (
          <GlassMenuItem key={key} label={entry.label} disabled={entry.disabled} onSelect={() => entry.action?.()}>
            {icon}<span className="truncate">{entry.label}</span>
            {entry.shortcut && <GlassMenuShortcut>{entry.shortcut}</GlassMenuShortcut>}
          </GlassMenuItem>
        );
      })}
    </>
  );
}

/**
 * AppMenu and ContextMenu: UI SDK's menu, opened by lok's own state and placed against lok's
 * anchor (the menu bar's button, or the pointer), on the glass card the kit gives a surface that
 * has no glass button to grow out of. Its rows, checks, shortcuts and submenus are the kit's.
 */
export function KitMenu({ items, open, onClose, anchor, label }: {
  items: readonly MenuEntry[];
  open: boolean;
  onClose: () => void;
  /** A CSS selector or element to drop from, or the viewport point to open at. */
  anchor: string | Element | { x: number; y: number };
  label?: string;
}) {
  // The card takes its tone from what it lies on in the page (the menu bar here, not what shows
  // through); a macOS menu follows the appearance instead: white glass in light, black in dark.
  const { colorScheme } = useTheme();
  const tint = { '--glass-tint': colorScheme === 'dark' ? '#000000' : '#ffffff' } as CSSProperties;
  return (
    <KitRoot className="contents">
      <Menu open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
        <MenuContent
          anchor={anchor}
          side="bottom"
          align="start"
          sideOffset={typeof anchor === 'object' && 'x' in anchor ? 2 : 6}
          collisionPadding={8}
          aria-label={label}
          data-glass-skip=""
          className="glass-menu"
          render={<GlassCard {...SURFACE_CARD} className={MENU_SURFACE} style={tint} />}
        >
          <div className={MENU_LIST}>
            <KitMenuEntries items={items} />
          </div>
        </MenuContent>
      </Menu>
    </KitRoot>
  );
}

/**
 * Select: the kit's GlassSelect. lok's dropdowns sit in toolbars and footers with no visible
 * label, so the kit's label is read out only; their groups come flattened (it has no headings).
 */
export function KitSelect({ value, onValueChange, options, className: _className, disabled, title, 'aria-label': ariaLabel }: {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly { value: string; label: string; disabled?: boolean }[];
  className?: string;
  disabled?: boolean;
  title?: string;
  'aria-label'?: string;
}) {
  return (
    <KitRoot className="contents">
      <GlassSelect
        label={<span className="sr-only">{ariaLabel ?? title}</span>}
        options={[...options]}
        value={value}
        onValueChange={(next) => { if (next !== null) onValueChange(next); }}
        disabled={disabled}
        tempo="quick"
        className="glass-select"
      />
    </KitRoot>
  );
}

/**
 * A question that must be answered (the system dialogs): the kit's alert GlassDialog, laid out
 * as Apple's alerts are, Cancel first and the main action trailing. Focus starts on Cancel.
 */
export function KitAlert({ title, message, cancel, confirm, onConfirm, onCancel }: {
  title: ReactNode;
  message: ReactNode;
  cancel: ReactNode;
  confirm: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  // Closing after the main action is not a cancel.
  const answered = useRef(false);
  return (
    <KitRoot className="contents">
      <GlassDialog alert open onOpenChange={(open) => { if (!open && !answered.current) onCancel(); }}>
        <GlassDialogContent>
          <GlassDialogTitle>{title}</GlassDialogTitle>
          <GlassDialogDescription>{message}</GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose>{cancel}</GlassDialogClose>
            <GlassDialogClose variant="solid" onClick={() => { answered.current = true; onConfirm(); }}>{confirm}</GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </KitRoot>
  );
}

export interface LauncherEntry {
  id: string;
  label: string;
  icon?: string;
  hint?: string;
}

const LAYER_ICONS: Record<string, ReactNode> = {
  Recent: <History />,
  Applications: <LayoutGrid />,
  Channels: <Folder />,
  System: <Power />,
};

/**
 * The launcher: the kit's GlassSearch, one field over lok's groups as its layers. Each layer
 * searches with lok's own ranking (`rank`, the fuzzy match), so results stay what they were; an
 * empty field lets its layers out as droplets, Recent first.
 */
export function KitLauncher({ groups, rank, onRun }: {
  groups: readonly { name: string; items: readonly LauncherEntry[] }[];
  rank: (query: string, items: readonly LauncherEntry[]) => LauncherEntry[];
  onRun: (id: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const { colorScheme } = useTheme();
  // Recent repeats what the other layers hold: it answers only once its own layer is chosen, as
  // lok's launcher never mixed recent items into a search.
  const [layer, setLayer] = useState<string | null>(null);
  useEffect(() => {
    root.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
  }, []);
  const toItem = (entry: LauncherEntry): GlassSearchItem => ({
    value: entry.id,
    label: entry.label,
    description: entry.hint,
    icon: entry.icon ? <CustomIcon iconType={entry.icon} className="size-4 shrink-0" /> : undefined,
  });
  const layers: GlassSearchLayer[] = groups
    .filter((group) => group.items.length > 0)
    .map((group) => ({
      value: group.name,
      label: group.name,
      icon: LAYER_ICONS[group.name] ?? <LayoutGrid />,
      search: async (query) => (group.name === 'Recent' && layer !== 'Recent' ? [] : (query.trim() ? rank(query, group.items) : [...group.items]).map(toItem)),
    }));
  return (
    <KitRoot className="contents">
      {/* Spotlight follows the appearance; the field would take its tone from the dimmed page under it. */}
      <div ref={root} className="glass-launcher" style={{ '--glass-tint': colorScheme === 'dark' ? '#000000' : '#ffffff' } as CSSProperties}>
        <GlassSearch
          label="Search"
          placeholder="Search apps and channels"
          layers={layers}
          arrive
          tempo="quick"
          layersAfter={0}
          empty="Nothing matches"
          limit={14}
          className="w-full"
          onLayerChange={setLayer}
          onAction={(item) => onRun(item.value)}
        />
      </div>
    </KitRoot>
  );
}

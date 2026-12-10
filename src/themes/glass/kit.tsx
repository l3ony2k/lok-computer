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
import { forwardRef, useEffect, type ComponentProps, type ReactNode, type Ref } from 'react';
import { GlassButton } from './liquid-glass/glass-button';
import { GlassTabs } from './liquid-glass/glass-tabs';
import { GlassButtonGroup, GlassButtonGroupItem, GlassButtonGroupSeparator } from './liquid-glass/glass-button-group';
import { Checkbox } from './liquid-glass/controls/Checkbox';
import { Switch } from './liquid-glass/controls/Switch';
import { RangeSlider } from './liquid-glass/controls/RangeSlider';
import { useTheme } from '@/hooks/useTheme';
import { LayoutGrid } from 'lucide-react';
import { CustomIcon } from '@/components/window/CustomIcon';
import { openLauncher } from '@/lib/launcher';
import { GlassToaster, toast as kitToast } from './liquid-glass/glass-toast';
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

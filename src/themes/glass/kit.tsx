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
import { forwardRef, type ComponentProps, type ReactNode, type Ref } from 'react';
import { GlassButton } from './liquid-glass/glass-button';
import { GlassTabs } from './liquid-glass/glass-tabs';
import { GlassButtonGroup, GlassButtonGroupItem } from './liquid-glass/glass-button-group';
import { Checkbox } from './liquid-glass/controls/Checkbox';
import { Switch } from './liquid-glass/controls/Switch';
import { RangeSlider } from './liquid-glass/controls/RangeSlider';
import { useTheme } from '@/hooks/useTheme';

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
export { GlassButtonGroup, GlassButtonGroupItem, GlassButtonGroupSeparator } from './liquid-glass/glass-button-group';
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

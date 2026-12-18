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
import { SvgDock } from './svgDock';
import { LiveGlass } from './liveGlass';
import './kit.css';
import { createPortal } from 'react-dom';
import { getOverlayRoot } from '@/lib/overlayRoot';
import { forwardRef, useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ComponentProps, type ReactNode, type Ref } from 'react';
import { GlassButton } from './liquid-glass/glass-button';
import { GlassTabs } from './liquid-glass/glass-tabs';
import { GlassSelect } from './liquid-glass/glass-select';
import { GlassSearch, type GlassSearchItem, type GlassSearchLayer } from './liquid-glass/glass-search';
import { GlassButtonGroup, GlassButtonGroupItem } from './liquid-glass/glass-button-group';
import { Switch } from './liquid-glass/controls/Switch';
import { RangeSlider } from './liquid-glass/controls/RangeSlider';
import { useTheme } from '@/hooks/useTheme';
import { Check, ChevronsUpDown, Folder, History, LayoutGrid, Power } from 'lucide-react';
import { CustomIcon } from '@/components/window/CustomIcon';
import { useResizeObserver } from '@/hooks/useResizeObserver';
import { Menu, MenuContent, MenuTrigger } from '@ui-sdk/react/menu';
import {
  GlassMenuCheckboxItem, GlassMenuItem, GlassMenuRadioGroup, GlassMenuRadioItem, GlassMenuSeparator, GlassMenuShortcut,
  GlassMenuSub, GlassMenuSubContent, GlassMenuSubTrigger,
} from './liquid-glass/glass-menu';
import { isDivider, type MenuEntry } from '@/components/menu/menuModel';
import { COHESION, getGlassEngine } from './liquid-glass/engine';
import { useIsMobile } from '@/hooks/use-mobile';

/**
 * Separate glass buttons never melt into each other here (the engine's documented switch:
 * `COHESION.on = false` turns it off everywhere). The engine pools every button on screen whatever
 * covers it, so a button melted into glass in a window behind the front one: bumps, horns and
 * drips on the front window's buttons. lok spaces its buttons apart, and a group is one body anyway.
 */
COHESION.on = false;

/**
 * The cursor light (`cursorLight`, on by default for every glass layer) turns each glass's rim
 * towards the mouse. The angle is one of the uniforms the engine compares before it draws, so
 * with it on, every mouse move re-renders every glass on screen, a WebGL pass and a canvas copy
 * each, including the controls of windows hidden behind others: with six apps open that was
 * most of the main thread while the pointer moved. Controls inside windows keep a still rim (as
 * a Mac's do); the Dock, menus, launcher and toasts, a handful of surfaces, keep the light. The
 * engine's own API: each view's `lens()` is wrapped as it is added; the kit is untouched.
 */
const LIT_SURFACES = '.glass-menu, .glass-launcher';
const glassEngine = typeof window === 'undefined' ? null : getGlassEngine();

/**
 * Glass inside a window lies on a flat panel. At the kit's full lighting (made for glass over a
 * picture) a white button there came out as a grey bevelled pillow with a drop shadow; a Mac's
 * in-window buttons are quiet capsules, and its glass is kept for what floats over content. So
 * those controls keep the kit's glass at a third of its light and less of its shadow (the lens's
 * own `strength` and `shadow`); the Dock, menus, launcher and toasts keep all of it.
 */
const WINDOW_GLASS = { strength: 0.45, shadow: 0.5 };
const softened = new WeakSet<object>();
if (glassEngine) {
  const add = glassEngine.add;
  glassEngine.add = (view) => {
    const lens = view.lens;
    let still: boolean | undefined;
    let svgHosted: boolean | undefined;
    view.lens = (refresh) => {
      // Glass that the SVG filter draws (the launcher's field) is not the engine's to picture or paint.
      if (svgHosted === undefined && view.canvas.isConnected) svgHosted = !!view.canvas.closest('.glass-launcher-svg');
      if (svgHosted) return null as unknown as ReturnType<typeof lens>;
      const read = lens(refresh);
      // Decided once a view is in the page: a control does not move between windows and the Dock.
      if (read && still === undefined) {
        const host = view.canvas.parentElement;
        if (host?.isConnected) still = !host.closest(LIT_SURFACES);
      }
      if (read?.cursorLight && still) read.cursorLight = false;
      // (Once per lens: the kit may hand the same object back.)
      if (read && still && !softened.has(read)) {
        softened.add(read);
        read.strength *= WINDOW_GLASS.strength;
        read.shadow *= WINDOW_GLASS.shadow;
      }
      return read;
    };
    add(view);
  };
}

/**
 * A glass control (its tinted body, and its canvas drawn past it) is no part of what the glass
 * beside it bends: the engine leaves out only the control itself, so neighbouring buttons each bent
 * the other's body again, bumps, notches and drips around them. `data-glass-skip` is the kit's own
 * mark for "not in the picture" (a control's own picture leaves it out anyway); every kit control
 * and canvas gets it as it appears.
 */
const GLASS_CANVAS = ':is(.lg-kit canvas[aria-hidden], .lg-kit [data-glass-host]):not([data-glass-skip])';
function markGlassCanvases(root: ParentNode) {
  for (const canvas of root.querySelectorAll(GLASS_CANVAS)) canvas.setAttribute('data-glass-skip', '');
}
if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  markGlassCanvases(document);
  // Only what was added is searched: a whole-document query on every insertion (a React commit
  // during a window drag adds nodes) cost more than the marking itself.
  new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches(GLASS_CANVAS)) node.setAttribute('data-glass-skip', '');
        else if (node.firstElementChild) markGlassCanvases(node);
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
}

/**
 * The menu bar is clear, so its words lie on the wallpaper: white on a dark picture, and on a pale
 * one (the white triangles of a bundled wallpaper) they vanished. As a Mac does, each end of the
 * bar reads the strip of picture under it and says whether it is light (`data-bar-start`,
 * `data-bar-end` on the root; theme.css turns the words dark there).
 */
const BAR_HEIGHT = 28;
/** Whether the strip of picture under each end of the bar (`spans`, in page pixels) is light. Throws on a picture it may not read. */
function barTones(image: HTMLImageElement, box: DOMRect, spans: [number, number][]): boolean[] {
  // The picture covers its box from the centre: the part of the file the bar's strip shows.
  const scale = Math.max(box.width / image.naturalWidth, box.height / image.naturalHeight);
  const left = (image.naturalWidth - box.width / scale) / 2;
  const top = (image.naturalHeight - box.height / scale) / 2;
  const canvas = document.createElement('canvas');
  canvas.width = 8;
  canvas.height = 2;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return [false, false];
  return spans.map(([from, to]) => {
    context.drawImage(image, left + (from - box.left) / scale, top, Math.max(1, to - from) / scale, BAR_HEIGHT / scale, 0, 0, 8, 2);
    const { data } = context.getImageData(0, 0, 8, 2);
    let light = 0;
    for (let i = 0; i < data.length; i += 4) light += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    return light / (data.length / 4) > 165;
  });
}
function setBarTones(tones: boolean[]) {
  const root = document.documentElement;
  (['barStart', 'barEnd'] as const).forEach((key, index) => {
    if (tones[index]) root.dataset[key] = 'light';
    else delete root.dataset[key];
  });
}
let barRead = 0;
function readBarTone() {
  const turn = ++barRead;
  const image = document.querySelector<HTMLImageElement>('img.desktop-wallpaper');
  const box = image?.getBoundingClientRect();
  const ends = [...document.querySelectorAll('.app-header > div')].map((end) => end.getBoundingClientRect());
  if (!image?.complete || !image.naturalWidth || !box?.width || ends.length !== 2) return setBarTones([]);
  // Only the picture under the words counts: a pale corner elsewhere in the strip is no reason.
  const spans = ends.map((end): [number, number] => [end.left, end.right]);
  try {
    setBarTones(barTones(image, box, spans));
  } catch {
    // A picture from elsewhere (a bundled wallpaper is a remote file) taints the canvas: asked
    // for again with CORS, which its host may grant; white words until then, and if it does not.
    setBarTones([]);
    const copy = new Image();
    copy.crossOrigin = 'anonymous';
    copy.onload = () => {
      if (turn !== barRead) return;
      try { setBarTones(barTones(copy, box, spans)); } catch { /* not ours to read */ }
    };
    copy.src = image.currentSrc || image.src;
  }
}
if (typeof document !== 'undefined') {
  readBarTone();
  // `load` does not bubble: caught on its way down.
  document.addEventListener('load', (event) => {
    if (event.target instanceof HTMLImageElement && event.target.matches('.desktop-wallpaper')) readBarTone();
  }, true);
  let resized = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resized);
    resized = requestAnimationFrame(readBarTone);
  });
}

export function KitRoot({ children, className }: { children: ReactNode; className?: string }) {
  const { colorScheme } = useTheme();
  return (
    <span className={className ? `lg-kit ${className}` : 'lg-kit contents'} data-theme={colorScheme}>
      {children}
    </span>
  );
}

/** KitRoot as a real box that can be measured (the tabs' fit). */
const KitRootSpan = forwardRef(function KitRootSpan({ children, className }: { children: ReactNode; className: string }, ref: Ref<HTMLSpanElement>) {
  const { colorScheme } = useTheme();
  return <span ref={ref} className={`lg-kit ${className}`} data-theme={colorScheme}>{children}</span>;
});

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
 * action Apple's blue. An icon button is round. Each keeps 2 px around it: lok spaces controls
 * 4–7 px apart, and the kit's glass bodies melt into each other closer than 8 px. A toggled button (`active`) keeps its
 * `data-active` for the app's own rules.
 */
export const KitButton = forwardRef(function KitButton(
  { size = 'md', active, variant = 'default', className, children, ...rest }: ButtonProps,
  ref: Ref<HTMLButtonElement>,
) {
  const primary = variant === 'primary';
  const classes = ['m-0.5 font-medium!', primary ? 'bg-[#0088ff] text-white' : 'border border-black/12 bg-white text-neutral-900 dark:border-white/14 dark:bg-neutral-700 dark:text-white', size === 'icon' && 'w-8 px-0', active && 'font-semibold', className]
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

/**
 * The width a row leaves for one of its children: the row's content box, less every sibling
 * that does not grow (spacers do) and the gaps between them. Measured from the row, not from
 * the child, so a strip that shrank to a pop-up still learns when there is room again.
 */
function spaceInRow(element: HTMLElement): number {
  const row = element.parentElement;
  if (!row) return element.clientWidth;
  const style = getComputedStyle(row);
  const inner = row.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  if (!style.display.includes('flex') || style.flexDirection.startsWith('column')) return inner;
  const visible = [...row.children].filter((child): child is HTMLElement => child instanceof HTMLElement && child.offsetParent !== null);
  const fixed = visible
    .filter((child) => child !== element && getComputedStyle(child).flexGrow === '0')
    .reduce((sum, child) => sum + child.getBoundingClientRect().width, 0);
  const gaps = (parseFloat(style.columnGap) || 0) * Math.max(0, visible.length - 1);
  return inner - fixed - gaps;
}

/**
 * Segmented (and TabStrip): a GlassTabs whose selection travels as a lens. When its row cannot
 * hold every choice (Chance's eight tabs on a phone), it becomes a pop-up button with the same
 * choices, as a macOS segmented control does in a narrow window, and returns when there is room.
 */
export function KitTabs<T extends string>({ label, value, options, onChange, className }: {
  label: string;
  value: T;
  options: readonly ChoiceOption<T>[];
  onChange: (value: T) => void;
  className?: string;
}) {
  const wrap = useRef<HTMLSpanElement>(null);
  const natural = useRef(0);
  const [compact, setCompact] = useState(false);
  useResizeObserver(wrap, (element) => {
    if (!compact) {
      const track = element.firstElementChild as HTMLElement | null;
      if (track) natural.current = track.scrollWidth + 4;
    }
    const fits = natural.current <= spaceInRow(element) + 0.5;
    if (fits === compact) setCompact(!fits);
  }, [compact, options.length], { layout: true, also: () => [wrap.current?.parentElement] });

  if (compact) {
    return (
      <span ref={wrap} className="inline-flex min-w-0">
        <KitPopUp
          aria-label={label}
          value={value}
          options={options.map((option) => ({ value: option.id, label: typeof option.label === 'string' ? option.label : option.title ?? option.id, disabled: option.disabled }))}
          onValueChange={(next) => onChange(next as T)}
        />
      </span>
    );
  }
  return (
    <KitRootSpan ref={wrap} className="inline-flex min-w-0 max-w-full">
      <GlassTabs<T>
        size="sm"
        aria-label={label}
        value={value}
        options={options.map((option) => ({
          value: option.id,
          label: option.label,
          icon: option.icon,
          // The visible word is the tab's name (voice control says it); a title names only an icon-only tab.
          'aria-label': typeof option.label === 'string' ? undefined : option.title,
        }))}
        onValueChange={(next) => { if (!options.find((option) => option.id === next)?.disabled) onChange(next); }}
        // The kit's small group track (p-0.5, corners concentric at 16 px), so tabs stand 32 px
        // tall like the buttons beside them: one height per row, as the kit asks.
        className={`w-fit max-w-full p-0.5! rounded-[16px]! ${className ?? ''}`}
        // The kit's dark pill (neutral-700) is a shade from its own track on a dark panel; a Mac's
        // selected segment is a clear step lighter, with a hairline of light on it.
        highlightClassName="bg-white shadow-[0_1px_2px_rgb(0_0_0/0.12)] dark:bg-[#636366] dark:shadow-[inset_0_0.5px_0_rgb(255_255_255/0.22),0_1px_2px_rgb(0_0_0/0.3)]"
      />
    </KitRootSpan>
  );
}

/**
 * ControlGroup: one GlassButtonGroup, tinted like the buttons (white, a lifted grey in dark),
 * 32 px tall like them. Its RetroButtons render as KitGroupItem.
 */
export function KitButtonGroup({ label, className, children }: { label?: string; className?: string; children: ReactNode }) {
  return (
    <KitRoot>
      <GlassButtonGroup size="sm" aria-label={label} className={`m-0.5 bg-white text-neutral-900 dark:bg-neutral-700 dark:text-white ${className ?? ''}`}>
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
 * Toggle: the words on the row's leading edge, the kit's Switch on its trailing edge (a
 * checkbox is a small native box before its words). The <label> around both names the control and lets a press on the words flip it.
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
  // A checkbox is the Mac's own: a small box before its words, filled with the accent when
  // ticked (theme.css draws it on the native input). The kit's Checkbox is a 28 px slab of
  // glass, which beside a line of 13 px text reads as a button, not a tick.
  if (kind === 'checkbox') {
    return (
      <label className={`glass-toggle ${className ?? ''}`} data-kind="checkbox" data-disabled={disabled || undefined}>
        <input type="checkbox" className="glass-check" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
        <span className="glass-toggle-text">{children}</span>
      </label>
    );
  }
  const Control = Switch;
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

/** The smallest tile of a phone's Dock, in px; theme.css's compact `--dock-tile` clamp starts here. */
const DOCK_MIN_TILE = 32;


/** The Dock (svgDock.tsx), told how wide the screen is. */
export function KitDock({ windows, activeWindow, onSelect, onMenu }: {
  windows: readonly { id: string; title: string; iconType?: string; minimized?: boolean }[];
  activeWindow: string | null;
  onSelect: (id: string) => void;
  onMenu: (id: string, x: number, y: number) => void;
}) {
  // A desktop's Dock is a shelf of large tiles (56 px, in a 64 px shelf with rounded-rectangle
  // corners); a phone keeps a 40 px row, which fits its width.
  const compact = useIsMobile();
  // A phone's tiles stop shrinking at a size a finger can still hit (DOCK_MIN_TILE in step with
  // theme.css); past that the Dock scrolls sideways instead of running off the screen.
  const crowded = compact && typeof window !== 'undefined'
    && (windows.length + 1) * (DOCK_MIN_TILE + 4) + 48 > window.innerWidth;
  return <SvgDock windows={windows} activeWindow={activeWindow} onSelect={onSelect} onMenu={onMenu} compact={compact} crowded={crowded} />;
}

/** The kit's menu surface (glass-menu.tsx's SURFACE), on the card its submenus use. */
const MENU_SURFACE = 'glass-menu-card overflow-visible! [--list-height:var(--available-height)] min-w-44 rounded-[12px] p-[5px] text-[13px] text-neutral-900 outline-none data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900 origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-[ending-style]:duration-100 data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 motion-reduce:scale-100!';

/** The list inside a menu card: it scrolls, without a bar as on a Mac, when taller than the room (the card itself must not). */
const MENU_LIST = 'flex max-h-[calc(var(--list-height,100dvh)-12px)] flex-col overflow-y-auto overscroll-contain [scrollbar-width:none]';

/** lok's menu model as the kit's menu parts. Rows beside a checked row are checkbox rows. */
/** A Mac menu row: 28 px, not the kit's 40 px touch row (its glass is the card's, not the row's). */
const ROW = 'h-6! rounded-[7px]! px-2.5! gap-2! font-normal! data-[highlighted]:bg-(--g-accent)! data-[highlighted]:text-white!';

/** A dark menu is charcoal, as a Mac's is; a light one white. Its glass is theme.css's `.glass-svg-menu`. */
function useMenuTone() {
  const { colorScheme } = useTheme();
  return { '--glass-tint': colorScheme === 'dark' ? '#28282a' : '#ffffff' } as CSSProperties;
}

/**
 * A menu's card. The glass is a layer behind the rows, not the card itself: a submenu opens inside
 * its parent's card, and anything inside an element with a backdrop filter can only filter that
 * element.
 */
const MenuSurface = forwardRef(function MenuSurface(
  { className = '', children, ...rest }: HTMLAttributes<HTMLDivElement>,
  ref: Ref<HTMLDivElement>,
) {
  return (
    <div ref={ref} {...rest} className={`${className} glass-svg-card`}>
      <LiveGlass aria-hidden="true" className="glass-svg-back glass-svg-menu" />
      {children}
    </div>
  );
});

/** Glass's live glass as a layer behind a panel's content (the panel takes `glass-svg-card`). */
export function KitGlassBack() {
  return <LiveGlass aria-hidden="true" className="glass-svg-back" />;
}

/** A chosen row's mark: a check on the leading edge, as in a Mac's menus (the kit's own mark trails the row). */
const CHECKED_ROW = '[&>.ml-auto]:hidden!';
function RowCheck({ checked }: { checked: boolean }) {
  return <Check aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={2.6} style={{ visibility: checked ? 'visible' : 'hidden' }} />;
}

function KitMenuEntries({ items }: { items: readonly MenuEntry[] }) {
  const choices = items.some((entry) => !isDivider(entry) && entry.checked !== undefined);
  // Once any row has an icon, every row keeps its column, so the words line up.
  const iconColumn = items.some((entry) => !isDivider(entry) && entry.icon);
  return (
    <>
      {items.map((entry, index) => {
        if (isDivider(entry)) return <GlassMenuSeparator key={`divider-${index}`} />;
        const key = `${index}-${entry.label}`;
        const icon = entry.icon ? <CustomIcon iconType={entry.icon} className="size-4 shrink-0" /> : iconColumn ? <span className="size-4 shrink-0" aria-hidden="true" /> : null;
        if (entry.subItems?.length) {
          return (
            <GlassMenuSub key={key}>
              <GlassMenuSubTrigger disabled={entry.disabled} className={ROW}>{icon}<span className="truncate">{entry.label}</span></GlassMenuSubTrigger>
              <GlassMenuSubContent
                className="[--list-height:var(--available-height)]"
                // The parent's card, not the kit's larger submenu (24 px corners, 15 px words); solid under reduced transparency.
                {...{ render: <MenuSurface className={`${MENU_SURFACE} [--list-height:var(--available-height)]`} /> }}
              >
                {/* Never the card itself (its glass is drawn past its box): a long list scrolls inside it. */}
                <div className={MENU_LIST}>
                  <KitMenuEntries items={entry.subItems} />
                </div>
              </GlassMenuSubContent>
            </GlassMenuSub>
          );
        }
        if (choices && entry.checked !== undefined) {
          return (
            <GlassMenuCheckboxItem key={key} className={`${ROW} ${CHECKED_ROW}`} value={key} label={entry.label} checked={!!entry.checked} disabled={entry.disabled} closeOnSelect onCheckedChange={() => entry.action?.()}>
              <RowCheck checked={!!entry.checked} />{icon}<span className="truncate">{entry.label}</span>
            </GlassMenuCheckboxItem>
          );
        }
        return (
          <GlassMenuItem key={key} className={ROW} label={entry.label} disabled={entry.disabled} onSelect={() => entry.action?.()}>
            {/* Beside rows that can be checked, a plain command keeps their column (and stays a plain menu item to a screen reader). */}
            {choices && <RowCheck checked={false} />}{icon}<span className="truncate">{entry.label}</span>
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
export function KitMenu({ items, open, onClose, anchor, label, side = 'bottom', align = 'start', keepMounted = false }: {
  items: readonly MenuEntry[];
  open: boolean;
  onClose: () => void;
  /** A CSS selector or element to drop from, or the viewport point to open at. */
  anchor: string | Element | { x: number; y: number };
  label?: string;
  side?: 'top' | 'bottom';
  align?: 'start' | 'center';
  /** Stay in the page, hidden, while closed (the system menu): its glass is measured once, not on every open. */
  keepMounted?: boolean;
}) {
  const tint = useMenuTone();
  return (
    <KitRoot className="contents">
      <Menu open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
        <MenuContent
          anchor={anchor}
          side={side}
          align={align}
          sideOffset={side === 'top' ? 8 : typeof anchor === 'object' && 'x' in anchor ? 2 : 6}
          collisionPadding={8}
          keepMounted={keepMounted}
          aria-label={label}
          data-glass-skip=""
          className="glass-menu"
          render={<MenuSurface className={MENU_SURFACE} style={tint} />}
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
 * It lies on a window's flat panel, so it is tinted like the buttons, not clear.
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
 * A dropdown inside a toolbar (Select's `compact`): a macOS pop-up button. The kit's GlassSelect
 * is 48 px, which would set a 48 px row among 32 px buttons; this is a small GlassButton showing
 * the choice and a chevron. The button is the menu's own trigger, so the keyboard works as in
 * any menu (Enter or Space opens it on the current choice, the arrows move, Enter picks, focus
 * comes back), and its rows are radio items: one choice of several, not checkboxes.
 */
export function KitPopUp({ value, onValueChange, options, disabled, title, 'aria-label': ariaLabel }: {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly { value: string; label: string; disabled?: boolean }[];
  disabled?: boolean;
  title?: string;
  'aria-label'?: string;
}) {
  const tint = useMenuTone();
  const current = options.find((option) => option.value === value);
  return (
    <Menu>
      <MenuTrigger
        disabled={disabled}
        aria-label={ariaLabel ? `${ariaLabel}: ${current?.label ?? ''}` : undefined}
        title={title}
        render={<KitButton className="glass-popup-button" />}
      >
        <span className="truncate">{current?.label ?? ''}</span>
        <ChevronsUpDown aria-hidden="true" className="opacity-60" />
      </MenuTrigger>
      <KitRoot className="contents">
        <MenuContent
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          aria-label={ariaLabel}
          data-glass-skip=""
          className="glass-menu"
          render={<MenuSurface className={MENU_SURFACE} style={tint} />}
        >
          {/* A long list (Clock's zones) stays a list, not a column the height of the screen. */}
          <div className={`${MENU_LIST} max-h-[min(calc(var(--list-height,100dvh)-12px),24rem)]!`}>
            <GlassMenuRadioGroup value={value} onValueChange={(next) => { if (typeof next === 'string') onValueChange(next); }}>
              {options.map((option) => (
                <GlassMenuRadioItem key={option.value} className={`${ROW} ${CHECKED_ROW}`} value={option.value} label={option.label} disabled={option.disabled} closeOnSelect>
                  <RowCheck checked={option.value === value} /><span className="truncate">{option.label}</span>
                </GlassMenuRadioItem>
              ))}
            </GlassMenuRadioGroup>
          </div>
        </MenuContent>
      </KitRoot>
    </Menu>
  );
}

/**
 * A question that must be answered (the system dialogs), laid out as Apple's alerts are, centred
 * over a dimmed desktop. Cancel is the blue button, has focus, and Escape presses it, as macOS
 * does for a disruptive choice.
 */
export function KitAlert({ title, message, cancel, confirm, onConfirm, onCancel }: {
  title: ReactNode; message: ReactNode; cancel: ReactNode; confirm: ReactNode; onConfirm: () => void; onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { cancelRef.current?.focus({ preventScroll: true }); }, []);
  return createPortal(
    <div className="glass-svg-alert-layer" onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); onCancel(); } }}>
      <div className="glass-svg-card glass-svg-alert" role="alertdialog" aria-modal="true" aria-labelledby="glass-svg-alert-title">
        <KitGlassBack />
        <div id="glass-svg-alert-title" className="glass-svg-alert-title">{title}</div>
        <div className="glass-svg-alert-message">{message}</div>
        <div className="glass-svg-alert-actions">
          <button type="button" onClick={onConfirm}>{confirm}</button>
          <button type="button" data-primary="" ref={cancelRef} onClick={onCancel}>{cancel}</button>
        </div>
      </div>
    </div>,
    getOverlayRoot(),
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
 * empty field shows its layers as round buttons beside it, Recent first. The kit keeps the
 * field's motion; its material is LiveGlass, laid into the kit's glass host, and the kit's own
 * canvas there is neither pictured nor painted (the engine wrapper above, theme.css).
 */
export function KitLauncher({ groups, rank, onRun }: {
  groups: readonly { name: string; items: readonly LauncherEntry[] }[];
  rank: (query: string, items: readonly LauncherEntry[]) => LauncherEntry[];
  onRun: (id: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const tint = useMenuTone();
  // Recent repeats what the other layers hold: it answers only once its own layer is chosen, as
  // lok's launcher never mixed recent items into a search.
  const [layer, setLayer] = useState<string | null>(null);
  // What was last searched for, so the empty state can name it as lok's own launcher does.
  const [asked, setAsked] = useState('');
  useEffect(() => {
    root.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
  }, []);
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setHost(root.current?.querySelector<HTMLElement>('[data-glass-host]') ?? null);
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
      search: async (query) => {
        setAsked(query.trim());
        return (group.name === 'Recent' && layer !== 'Recent' ? [] : (query.trim() ? rank(query, group.items) : [...group.items]).map(toItem));
      },
    }));
  return (
    <KitRoot className="contents">
      {/* Spotlight follows the appearance; the field would otherwise take its tone from the page under it. */}
      <div ref={root} className="glass-launcher glass-launcher-svg" style={{ ...tint, '--glass-drops': Math.min(4, layers.length) } as CSSProperties}>
        {host && createPortal(<LiveGlass aria-hidden="true" className="glass-svg-back glass-svg-menu" />, host)}
        <GlassSearch
          label="Search"
          // Constant: the layer's chip names the layer, and a changed placeholder is drawn twice.
          placeholder="Search"
          layers={layers}
          arrive
          tempo="quick"
          layersAfter={0}
          empty={asked ? `Nothing matches “${asked}”` : 'Nothing matches'}
          limit={14}
          className="w-full"
          onLayerChange={setLayer}
          onAction={(item) => onRun(item.value)}
        />
      </div>
    </KitRoot>
  );
}

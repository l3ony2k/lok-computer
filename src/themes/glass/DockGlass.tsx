import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useWindowState } from '@/hooks/useWindowManager';
import { useTheme } from '@/hooks/useTheme';
import { GlassLayer, type GlassOptics } from './liquid-glass/glass-layer';

/**
 * The glass theme's Dock: Liquid Glass UI's clear glass, drawn in WebGL2 behind
 * the Dock's shelf (the host, marked `data-glass-host` by the Taskbar). It bends
 * and frosts the wallpaper behind it. Until the first frame, without WebGL2, and
 * when the visitor asks for reduced transparency, the shelf keeps the theme's
 * CSS glass. Loaded only with the glass theme.
 */

/** A bezel of glass, lit along its rim, clear enough that the wallpaper reads through it. */
const BASE_OPTICS: GlassOptics = {
  bendMode: 'bezel',
  bendDepth: 0.55,
  refraction: 1.6,
  dispersion: 0.45,
  rimShine: 0.55,
  saturation: 1.4,
  frostMix: 0.85,
  borderColor: '#ffffff',
  borderWidth: 0.8,
  cursorLight: false,
  shadow: 0.7,
  shadowFlush: true,
};

/*
 * The layer picks light or dark glass from the colour behind the shelf, and the
 * wallpaper there is deep blue whatever the scheme. The scheme decides instead:
 * both branches get the same tint, so the Dock matches the menu bar.
 */
const LIGHT = { tint: 0.52, tintColor: '#ffffff', borderColor: '#ffffff', borderAlpha: 0.5 };
const DARK = { tint: 0.42, tintColor: '#1c1c1e', borderColor: '#ffffff', borderAlpha: 0.2 };

const REDUCED_TRANSPARENCY = '(prefers-reduced-transparency: reduce)';
const subscribeReduced = (onChange: () => void) => {
  const query = window.matchMedia?.(REDUCED_TRANSPARENCY);
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
};
const prefersReducedTransparency = () => window.matchMedia?.(REDUCED_TRANSPARENCY).matches ?? false;

/** Tells the glass to take a new picture of what lies behind it. */
const remeasure = (host: Element | null | undefined) => host?.dispatchEvent(new Event('glass-measure'));

const DockGlass = () => {
  const anchor = useRef<HTMLSpanElement>(null);
  const { windows, activeWindow } = useWindowState();
  const { colorScheme } = useTheme();
  const reduced = useSyncExternalStore(subscribeReduced, prefersReducedTransparency, () => false);
  const tone = colorScheme === 'dark' ? DARK : LIGHT;

  const optics = useMemo<GlassOptics>(() => ({
    ...BASE_OPTICS,
    tintColor: tone.tintColor,
    borderColor: tone.borderColor,
    borderAlpha: tone.borderAlpha,
    dark: tone,
  }), [tone]);

  // The shelf grows and shrinks with the open windows; measure the glass again with it.
  const layout = windows.map((window) => `${window.id}:${window.minimized ? 1 : 0}`).join('|');
  useEffect(() => {
    remeasure(anchor.current?.parentElement);
  }, [layout, activeWindow, colorScheme]);

  return (
    <>
      <GlassLayer material="clear" tint={tone.tint} blur={2} swell={false} pull={false} disabled={reduced} optics={optics} />
      <span ref={anchor} hidden />
    </>
  );
};

export default DockGlass;

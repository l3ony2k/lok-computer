import { useEffect, useRef } from 'react';
import { useWindowState } from '@/hooks/useWindowManager';
import { GlassLayer, type GlassOptics } from './liquid-glass/glass-layer';

/**
 * The glass theme's Dock: Liquid Glass UI's clear glass, drawn in WebGL2 behind
 * the task strip (the host, marked `data-glass-host` by the Taskbar). It bends
 * and frosts the wallpaper and whatever window passes behind it. Until the
 * first frame, and for good without WebGL2, the strip keeps the theme's CSS
 * glass. Loaded only with the glass theme.
 */

/** A bezel of glass, lit along its rim, clear enough that the wallpaper reads through it. */
const DOCK_OPTICS: GlassOptics = {
  bendMode: 'bezel',
  bendDepth: 0.55,
  refraction: 1.6,
  dispersion: 0.45,
  rimShine: 0.55,
  saturation: 1.5,
  frostMix: 0.85,
  borderColor: '#ffffff',
  borderAlpha: 0.35,
  borderWidth: 0.8,
  cursorLight: false,
  shadow: 0.7,
  shadowFlush: true,
  dark: { tint: 0.4, tintColor: '#1c1c1e', borderColor: '#ffffff', borderAlpha: 0.22 },
};

/** Tells the glass to take a new picture of what lies behind it. */
const remeasure = (host: Element | null | undefined) => host?.dispatchEvent(new Event('glass-measure'));

const DockGlass = () => {
  const anchor = useRef<HTMLSpanElement>(null);
  const { windows, activeWindow } = useWindowState();

  // A window that moved, opened, closed or came to the front may now lie behind the Dock.
  const layout = windows.map((window) => `${window.id}:${window.x},${window.y},${window.width}x${window.height}:${window.minimized ? 1 : 0}:${window.maximized ? 1 : 0}`).join('|');
  useEffect(() => {
    remeasure(anchor.current?.parentElement);
  }, [layout, activeWindow]);

  return (
    <>
      <GlassLayer material="clear" tint={0.32} blur={2} swell={false} pull={false} optics={DOCK_OPTICS} />
      <span ref={anchor} hidden />
    </>
  );
};

export default DockGlass;

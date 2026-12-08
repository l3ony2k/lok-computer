import { useEffect, useSyncExternalStore } from 'react';
import DockGlass from './DockGlass';
import { lensSupported, startLens } from './lens';

/**
 * The glass theme's live effects, mounted by the Taskbar under that theme only.
 * Where the browser can refract the page through an SVG backdrop filter
 * (Chromium), `lens.ts` gives every glass surface, the Dock included, real
 * refraction of what lies under it. Elsewhere the Dock keeps its WebGL glass
 * and the other surfaces their frosted CSS glass. With reduced transparency
 * neither runs.
 */

const REDUCED_TRANSPARENCY = '(prefers-reduced-transparency: reduce)';
const subscribeReduced = (onChange: () => void) => {
  const query = window.matchMedia?.(REDUCED_TRANSPARENCY);
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
};
const prefersReducedTransparency = () => window.matchMedia?.(REDUCED_TRANSPARENCY).matches ?? false;

const GlassEffects = () => {
  const reduced = useSyncExternalStore(subscribeReduced, prefersReducedTransparency, () => false);
  const lens = !reduced && lensSupported();

  useEffect(() => (lens ? startLens() : undefined), [lens]);

  return lens || reduced ? null : <DockGlass />;
};

export default GlassEffects;

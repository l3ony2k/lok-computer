/* eslint-disable react-refresh/only-export-components -- provider and hook share one module */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useTheme } from '@/hooks/useTheme';

// PROTOTYPE (glass-svg-dock): `?dock=svg|kit` picks the Dock's engine. Read here, at start-up, since
// the route interpreter resets the address before the kit's chunk arrives.
try {
  const asked = new URLSearchParams(window.location.search).get('dock');
  if (asked === 'svg' || asked === 'kit') window.localStorage.setItem('lok.glassDock', asked);
} catch { /* no storage: the kit's Dock */ }

/**
 * The Glass theme draws lok's shared controls with Liquid Glass UI's components. The kit,
 * UI SDK and the kit's Tailwind v4 stylesheet are one lazy chunk (`src/themes/glass/kit.tsx`),
 * downloaded only while Glass is the theme. Until it arrives, and in every other theme, the
 * primitives render their own markup; `useGlassKit()` says which.
 */
export type GlassKit = typeof import('@/themes/glass/kit');

const GlassKitContext = createContext<GlassKit | null>(null);

let loading: Promise<GlassKit> | null = null;
export const loadGlassKit = () => (loading ??= import('@/themes/glass/kit'));

export function GlassKitProvider({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  const [kit, setKit] = useState<GlassKit | null>(null);
  const active = theme === 'glass';

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    loadGlassKit()
      .then((module) => { if (!cancelled) setKit(() => module); })
      .catch(() => { loading = null; });
    return () => { cancelled = true; };
  }, [active]);

  return <GlassKitContext.Provider value={active ? kit : null}>{children}</GlassKitContext.Provider>;
}

/** The kit while the Glass theme is on and loaded, else null: render your own markup. */
export const useGlassKit = () => useContext(GlassKitContext);

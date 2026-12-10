/**
 * Which open window a deep link should reuse instead of opening another.
 *
 * A link names an Application and the props its path and query carry. A window
 * of that Application already shows the link when every prop the link names is
 * equal in the window; props the link leaves out (view state the app reported
 * later) do not count. Reloading a share link then focuses what it opened last
 * time instead of piling up copies.
 */
export interface MatchableWindow {
  id: string;
  componentType?: string;
  zIndex: number;
  minimized?: boolean;
  props?: Record<string, unknown>;
}

const sameValue = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
};

export const findRouteWindow = <T extends MatchableWindow>(
  windows: readonly T[],
  componentType: string,
  linkProps: Record<string, unknown>,
): T | undefined => {
  const keys = Object.keys(linkProps).filter((key) => linkProps[key] !== undefined && typeof linkProps[key] !== 'function');
  const matches = windows.filter((window) => (
    window.componentType === componentType
    && keys.every((key) => sameValue(window.props?.[key], linkProps[key]))
  ));
  // The frontmost match is the one the visitor last looked at.
  return matches.sort((a, b) => b.zIndex - a.zIndex)[0];
};

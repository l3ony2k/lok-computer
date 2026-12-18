import { createContext, useContext } from 'react';

/**
 * What an app may ask of the window it runs in. `width()` is null when the
 * window has no width of its own to give (maximized, or a one-window layout),
 * and `setWidth` does nothing then.
 */
export interface OwnWindow {
  width: () => number | null;
  setWidth: (width: number) => void;
}

const NO_WINDOW: OwnWindow = { width: () => null, setWidth: () => undefined };

export const OwnWindowContext = createContext<OwnWindow>(NO_WINDOW);

/** The window this app is mounted in. Stable for the window's life. */
export const useOwnWindow = () => useContext(OwnWindowContext);

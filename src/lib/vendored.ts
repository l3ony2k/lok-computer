/**
 * Files the repository's convention scans skip: third-party code kept verbatim (Liquid Glass
 * UI, customised only through its props) and what is generated from it (the kit's Tailwind
 * v4 stylesheet, scripts/glass-kit-css.mjs). Their own conventions stand.
 */
export const VENDORED_PATHS = ['src/themes/glass/liquid-glass/', 'src/themes/glass/kit.css'] as const;

export const isVendored = (file: string) => VENDORED_PATHS.some((path) => file.startsWith(path));

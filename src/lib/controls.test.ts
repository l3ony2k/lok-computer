import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { isVendored } from './vendored';

/**
 * A bare <select> opens the operating system's list, which no theme can style.
 * Dropdowns go through components/ui/Select, whose list is drawn with the
 * theme's menu classes.
 */
describe('form controls', () => {
  it('builds every dropdown with Select', async () => {
    const offenders: string[] = [];
    for await (const file of new Glob('src/**/*.tsx').scan({ cwd: process.cwd() })) {
      if (isVendored(file)) continue;
      if (file === 'src/components/ui/Select.tsx') continue;
      const lines = (await Bun.file(file).text()).split('\n');
      lines.forEach((line, index) => {
        if (/<select\b/.test(line)) offenders.push(`${file}:${index + 1}: ${line.trim()}`);
      });
    }
    expect(offenders).toEqual([]);
  });

  /**
   * Tab strips go through components/ui/TabStrip, which lays tabs out in rows
   * (the selected tab's row against the page) and gives them tab roles; a
   * hand-built `.app-tab-bar` would miss both.
   */
  it('builds every tab strip with TabStrip', async () => {
    const offenders: string[] = [];
    for await (const file of new Glob('src/**/*.tsx').scan({ cwd: process.cwd() })) {
      if (isVendored(file)) continue;
      if (file === 'src/components/ui/TabStrip.tsx') continue;
      const lines = (await Bun.file(file).text()).split('\n');
      lines.forEach((line, index) => {
        if (/\bapp-tab-bar\b/.test(line)) offenders.push(`${file}:${index + 1}: ${line.trim()}`);
      });
    }
    expect(offenders).toEqual([]);
  });

  /**
   * A menu row's keyboard (or pointer-followed) highlight is `data-highlighted`,
   * the attribute every theme's menu highlight styles. A row marked another way
   * (the launcher once used `data-active`) misses each theme's highlight rules.
   */
  it('highlights menu rows with data-highlighted only', async () => {
    const offenders: string[] = [];
    for await (const file of new Glob('src/**/*.tsx').scan({ cwd: process.cwd() })) {
      if (isVendored(file)) continue;
      const text = await Bun.file(file).text();
      if (!/\bmenu-item-button\b/.test(text)) continue;
      text.split('\n').forEach((line, index) => {
        if (/\bdata-active=/.test(line)) offenders.push(`${file}:${index + 1}: ${line.trim()}`);
      });
    }
    expect(offenders).toEqual([]);
  });

  /**
   * Radio groups go through components/ui/Segmented, which draws them with
   * RetroButton (so every skin draws them) and gives them arrow-key, Home and
   * End navigation with one tab stop. ThemePicker's swatch grid is a gallery of
   * cards, not a row of buttons, and keeps its own radios.
   */
  it('builds every radio group with Segmented', async () => {
    const allowed = new Set(['src/components/ui/Segmented.tsx', 'src/components/system/ThemePicker.tsx']);
    const offenders: string[] = [];
    for await (const file of new Glob('src/**/*.tsx').scan({ cwd: process.cwd() })) {
      if (isVendored(file)) continue;
      if (allowed.has(file)) continue;
      const lines = (await Bun.file(file).text()).split('\n');
      lines.forEach((line, index) => {
        if (/role=\{?["']radio["']/.test(line)) offenders.push(`${file}:${index + 1}: ${line.trim()}`);
      });
    }
    expect(offenders).toEqual([]);
  });

  /**
   * Two-step "click again to confirm" buttons go through
   * components/ui/ConfirmButton, which clears its disarm timers; the
   * hand-written `onBlur={() => setTimeout(...)}` copies never did.
   */
  it('builds every click-twice confirmation with ConfirmButton', async () => {
    const offenders: string[] = [];
    for await (const file of new Glob('src/**/*.tsx').scan({ cwd: process.cwd() })) {
      if (isVendored(file)) continue;
      if (file === 'src/components/ui/ConfirmButton.tsx') continue;
      const lines = (await Bun.file(file).text()).split('\n');
      lines.forEach((line, index) => {
        if (/onBlur=\{\s*\(\)\s*=>\s*setTimeout\(/.test(line)) offenders.push(`${file}:${index + 1}: ${line.trim()}`);
      });
    }
    expect(offenders).toEqual([]);
  });

  /**
   * A window footer is an `.app-footer-row` (with `.app-footer-note` for small
   * muted status text and `.app-footer-actions` for its buttons), so every theme
   * styles one footer. A hand-written footer row (Are.na once had its own)
   * misses the themes' status-bar rules.
   */
  it('builds every window footer from app-footer-row', async () => {
    const offenders: string[] = [];
    for await (const file of new Glob('src/**/*.tsx').scan({ cwd: process.cwd() })) {
      if (isVendored(file)) continue;
      const lines = (await Bun.file(file).text()).split('\n');
      lines.forEach((line, index) => {
        if (!/\bfooter=\{/.test(line)) return;
        if (!/\bapp-footer-row\b/.test(lines.slice(index, index + 4).join('\n'))) offenders.push(`${file}:${index + 1}`);
      });
    }
    expect(offenders).toEqual([]);
  });

  /**
   * Popups portal into getOverlayRoot(), so inside the Palm phone frame they
   * open in the frame. The theme switch confirmation is the one exception: it
   * covers the whole screen before the frame exists.
   */
  it('portals popups into the overlay root', async () => {
    const allowed = new Set(['src/components/system/ThemePicker.tsx']);
    const offenders: string[] = [];
    for await (const file of new Glob('src/**/*.tsx').scan({ cwd: process.cwd() })) {
      if (isVendored(file)) continue;
      if (allowed.has(file)) continue;
      const text = await Bun.file(file).text();
      if (!/\bcreatePortal\(/.test(text)) continue;
      text.split('\n').forEach((line, index) => {
        if (/^\s*document\.body\s*,?\s*\)?\s*$|,\s*document\.body\s*\)/.test(line)) offenders.push(`${file}:${index + 1}: ${line.trim()}`);
      });
    }
    expect(offenders).toEqual([]);
  });

  /**
   * On/off settings go through components/ui/Toggle and setting sliders through
   * components/ui/RangeInput: every theme skins the native inputs they render, and Glass
   * draws Liquid Glass UI's Switch and RangeSlider (and a Mac's small checkbox) instead. Media's seek bar shows
   * buffering as well as its value and stays a native input.
   */
  it('builds every checkbox with Toggle and every setting slider with RangeInput', async () => {
    const allowed: Record<string, RegExp> = {
      'src/components/ui/Toggle.tsx': /type="checkbox"/,
      // Toggle's own Glass rendering: the Mac's small checkbox.
      'src/themes/glass/kit.tsx': /type="checkbox" className="glass-check"/,
      'src/components/ui/RangeInput.tsx': /type="range"/,
      'src/apps/media/MediaPlayerApp.tsx': /type="range"/,
    };
    const offenders: string[] = [];
    for await (const file of new Glob('src/**/*.tsx').scan({ cwd: process.cwd() })) {
      if (isVendored(file)) continue;
      const lines = (await Bun.file(file).text()).split('\n');
      lines.forEach((line, index) => {
        const match = /type=["'](checkbox|range)["']/.exec(line);
        if (match && !allowed[file]?.test(line)) offenders.push(`${file}:${index + 1}: ${line.trim()}`);
      });
    }
    expect(offenders).toEqual([]);
  });

  /**
   * Related buttons side by side go through components/ui/ControlGroup, which Glass draws as
   * one button group (separate glass buttons closer than 6 px melt into each other).
   */
  it('builds every button group with ControlGroup', async () => {
    const offenders: string[] = [];
    for await (const file of new Glob('src/**/*.tsx').scan({ cwd: process.cwd() })) {
      if (isVendored(file) || file === 'src/components/ui/ControlGroup.tsx') continue;
      const lines = (await Bun.file(file).text()).split('\n');
      lines.forEach((line, index) => {
        if (/className=["'{][^"']*\bapp-control-group\b(?! media-player-volume)/.test(line)) offenders.push(`${file}:${index + 1}: ${line.trim()}`);
      });
    }
    expect(offenders).toEqual([]);
  });
  /** Toasts go through src/lib/toast.ts, so Glass can draw them with the kit's toaster. */
  it('raises every toast through lib/toast', async () => {
    const allowed = new Set(['src/lib/toast.ts', 'src/components/ui/sonner.tsx']);
    const offenders: string[] = [];
    for await (const file of new Glob('src/**/*.{ts,tsx}').scan({ cwd: process.cwd() })) {
      if (isVendored(file) || allowed.has(file)) continue;
      const lines = (await Bun.file(file).text()).split('\n');
      lines.forEach((line, index) => {
        if (/from ["']sonner["']/.test(line)) offenders.push(`${file}:${index + 1}: ${line.trim()}`);
      });
    }
    expect(offenders).toEqual([]);
  });
});

import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';

/**
 * Scrollers contain their overscroll only while they overflow: an animation on
 * a scroll timeline sets `overscroll-behavior` (see "Scroll chaining" in
 * src/index.css). An element has one `animation` list, so any other rule that
 * animates one of these elements would silently drop its containment.
 */
const SCROLLER_CLASSES = ['window-content-area', 'scrollable-area', 'lok-reader-media-strip'];
const CONTAINMENT = /^contain-overscroll/;

describe('overscroll containment', () => {
  it('is the only animation on a scroller class', async () => {
    const offenders: string[] = [];
    for await (const file of new Glob('src/**/*.css').scan({ cwd: process.cwd() })) {
      // The vendored kit and the stylesheet compiled from it style none of these classes.
      if (file.includes('liquid-glass') || file.endsWith('glass/kit.css')) continue;
      const css = (await Bun.file(file).text()).replace(/\/\*[\s\S]*?\*\//g, '');
      for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const animation = /(?:^|[;\s])animation(?:-name)?\s*:\s*([^;]+)/.exec(body)?.[1].trim();
        if (!animation || CONTAINMENT.test(animation)) continue;
        for (const selector of selectors.split(',')) {
          // The element a selector styles is its last compound.
          const subject = selector.trim().split(/[\s>+~]+/).pop() ?? '';
          if (SCROLLER_CLASSES.some((name) => new RegExp(`\\.${name}(?![\\w-])`).test(subject))) {
            offenders.push(`${file}: ${selector.trim()} { animation: ${animation} }`);
          }
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('keeps the plain rule for browsers without scroll timelines and for Glass', async () => {
    const css = await Bun.file('src/index.css').text();
    expect(css).toMatch(/\.window-content-area,\s*\.scrollable-area\s*\{\s*overscroll-behavior:\s*contain;/);
    expect(css).toMatch(/@supports \(animation-timeline: scroll\(\)\)\s*\{\s*html:not\(\[data-theme="glass"\]\) \.window-content-area/);
  });
});

import { describe, expect, it } from 'bun:test';
// @ts-expect-error: a plain ES module script without types.
import { readStamp, sourceStamp } from '../../../scripts/glass-kit-css.mjs';

describe('glass kit stylesheet', () => {
  it('is built from the current kit and glass components (run `bun run glass:css`)', () => {
    expect(readStamp()).toBe(sourceStamp());
  });
});

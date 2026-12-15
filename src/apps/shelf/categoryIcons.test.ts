import { describe, expect, test } from 'bun:test';
import { SHELF_CATEGORY_GRIDS, SHELF_ICON_GRID } from './categoryIcons';

describe('shelf category icons', () => {
  test('every glyph is a full 12×12 grid of # and .', () => {
    for (const [name, rows] of Object.entries(SHELF_CATEGORY_GRIDS)) {
      expect(`${name}:${rows.length}`).toBe(`${name}:${SHELF_ICON_GRID}`);
      for (const row of rows) expect(`${name}:${row}`).toMatch(new RegExp(`^${name}:[#.]{${SHELF_ICON_GRID}}$`));
    }
  });

  test('covers every NeoDB category the Shelf labels, plus the fallback', () => {
    for (const name of ['movie', 'book', 'tv', 'music', 'game', 'podcast', 'performance', 'item']) {
      expect(Object.keys(SHELF_CATEGORY_GRIDS)).toContain(name);
    }
  });
});

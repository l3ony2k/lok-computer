/*
 * The Shelf's category marks: one-colour pixel glyphs on a 12×12 grid, drawn as inline SVG in the
 * text colour. They replace Noto Emoji, which came from Google Fonts: nothing is downloaded, they
 * are sharp at the 12 px they are shown at, and every theme recolours them.
 */
const GRIDS = {
  movie: [
    '............',
    '..##.##.##.#',
    '.##.##.##.##',
    '############',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '############',
    '............',
  ],
  book: [
    '............',
    '............',
    '.####..####.',
    '#....##....#',
    '#....##....#',
    '#....##....#',
    '#....##....#',
    '#....##....#',
    '#....##....#',
    '#####..#####',
    '....####....',
    '............',
  ],
  tv: [
    '..#......#..',
    '...#....#...',
    '....#..#....',
    '############',
    '#........#.#',
    '#........###',
    '#........#.#',
    '#........###',
    '#........#.#',
    '############',
    '.##......##.',
    '............',
  ],
  music: [
    '............',
    '....########',
    '....########',
    '....#......#',
    '....#......#',
    '....#......#',
    '....#......#',
    '..###....###',
    '.####...####',
    '.####...####',
    '..##.....##.',
    '............',
  ],
  game: [
    '............',
    '............',
    '.##########.',
    '############',
    '##.######.##',
    '#...####.#.#',
    '##.######.##',
    '############',
    '###......###',
    '.#........#.',
    '............',
    '............',
  ],
  podcast: [
    '....####....',
    '....####....',
    '....####....',
    '....####....',
    '..#.####.#..',
    '..#.####.#..',
    '..#......#..',
    '...######...',
    '.....##.....',
    '.....##.....',
    '...######...',
    '............',
  ],
  performance: [
    '............',
    '.##########.',
    '#..........#',
    '#.###..###.#',
    '#.###..###.#',
    '#..........#',
    '#..........#',
    '#.#......#.#',
    '.#.######.#.',
    '.#........#.',
    '..########..',
    '............',
  ],
  // Not a category: the mark for "lok wrote about this".
  note: [
    '............',
    '.##########.',
    '#..........#',
    '#.######...#',
    '#..........#',
    '#.####.....#',
    '#..........#',
    '.###.######.',
    '...#.#......',
    '...##.......',
    '...#........',
    '............',
  ],
  item: [
    '..######....',
    '..#....##...',
    '..#....#.#..',
    '..#....####.',
    '..#.......#.',
    '..#.####..#.',
    '..#.......#.',
    '..#.####..#.',
    '..#.......#.',
    '..#.......#.',
    '..#########.',
    '............',
  ],
} as const;

export const SHELF_ICON_GRID = 12;

/** One path per glyph: a run of filled cells in a row is one rectangle. */
const toPath = (rows: readonly string[]): string =>
  rows
    .map((row, y) =>
      [...row.matchAll(/#+/g)].map((run) => `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`).join(''),
    )
    .join('');

export const SHELF_CATEGORY_GRIDS: Record<string, readonly string[]> = GRIDS;

const PATHS: Record<string, string> = Object.fromEntries(
  Object.entries(GRIDS).map(([name, rows]) => [name, toPath(rows)]),
);

export function ShelfCategoryIcon({ category, size = SHELF_ICON_GRID, className }: {
  category: string;
  /** Shown size in px; whole multiples of 12 keep the pixels square. */
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox={`0 0 ${SHELF_ICON_GRID} ${SHELF_ICON_GRID}`}
      shapeRendering="crispEdges"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={PATHS[category] ?? PATHS.item} />
    </svg>
  );
}

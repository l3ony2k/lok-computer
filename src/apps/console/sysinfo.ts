/**
 * What `fastfetch` shows: the console's picture of the machine it runs on, which is a browser tab.
 * Pure, so the lines can be tested; the caller reads the browser.
 */

/**
 * The logo beside the facts: the favicon's computer, the word "lok" on its screen over the base with
 * the disk slot. Plain ASCII, so every theme's face sets it straight, and about as tall as the facts.
 */
export const LOGO = [
  ".--------------------.",
  "| .----------------. |",
  "| |  _       _     | |",
  "| | | | ___ | | __ | |",
  "| | | |/ _ \\| |/ / | |",
  "| | | | (_) |   <  | |",
  "| | |_|\\___/|_|\\_\\ | |",
  "| |                | |",
  "| '----------------' |",
  "'-------.----.-------'",
  ".-------'----'-------.",
  "| [=======]        o |",
  "'--------------------'",
];

/** The browser and its major version from a user agent string, most specific name first. */
export const browserName = (userAgent: string): string => {
  const known: Array<[name: string, pattern: RegExp]> = [
    ['Edge', /Edg\/(\d+)/],
    ['Opera', /OPR\/(\d+)/],
    ['Firefox', /Firefox\/(\d+)/],
    ['Chrome', /Chrom(?:e|ium)\/(\d+)/],
    ['Safari', /Version\/(\d+).*Safari/],
  ];
  for (const [name, pattern] of known) {
    const match = pattern.exec(userAgent);
    if (match) return `${name} ${match[1]}`;
  }
  return 'a web browser';
};

/** A span of time as fastfetch writes it: "2 hours, 5 mins", "40 secs". */
export const uptime = (ms: number): string => {
  const seconds = Math.floor(ms / 1000);
  const parts: Array<[number, string]> = [
    [Math.floor(seconds / 86400), 'day'],
    [Math.floor(seconds / 3600) % 24, 'hour'],
    [Math.floor(seconds / 60) % 60, 'min'],
  ];
  const shown = parts.filter(([count]) => count > 0).map(([count, unit]) => `${count} ${unit}${count === 1 ? '' : 's'}`);
  return shown.length ? shown.join(', ') : `${seconds} sec${seconds === 1 ? '' : 's'}`;
};

export interface SystemFacts {
  version: string;
  userAgent: string;
  kernel: string;
  uptimeMs: number;
  apps: number;
  windows: number;
  width: number;
  height: number;
  scale: number;
  theme: string;
  scheme: string;
  font: string;
  locale: string;
}

/** The facts in fastfetch's order, as label and value. */
export const systemRows = (facts: SystemFacts): Array<[string, string]> => [
  ['OS', `lok.computer ${facts.version}`],
  ['Host', browserName(facts.userAgent)],
  ['Kernel', facts.kernel],
  ['Uptime', uptime(facts.uptimeMs)],
  ['Packages', `${facts.apps} (apps)`],
  ['Shell', 'console'],
  ['Display', `${facts.width}x${facts.height}${facts.scale === 1 ? '' : ` @ ${facts.scale}x`}`],
  ['WM', `${facts.windows} ${facts.windows === 1 ? 'window' : 'windows'} open`],
  ['Theme', `${facts.theme} [${facts.scheme}]`],
  ['Font', facts.font],
  ['Locale', facts.locale],
];

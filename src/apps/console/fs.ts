/**
 * The console's file system: a small read-only tree with the directories a shell user reaches for
 * (`/etc`, `/home`, `/usr/share`…), so `ls`, `cd`, `pwd` and `cat` answer as they would on a real
 * machine. Nothing is stored; the applications and themes are listed from the catalogs.
 */

/** A directory, a text file (its content), a binary, a directory the user may not enter or a file they may not read. */
export type FsNode = string | typeof BINARY | typeof DENIED | typeof LOCKED | FsDir;
export interface FsDir { [name: string]: FsNode }

export const BINARY = Symbol('binary');
export const DENIED = Symbol('denied directory');
export const LOCKED = Symbol('unreadable file');
export const HOME = '/home/user';

export const isDir = (node: FsNode | undefined): node is FsDir => typeof node === 'object' && node !== null;

const files = (names: string[], content: FsNode = BINARY): FsDir => Object.fromEntries(names.map((name) => [name, content]));

export const buildFs = ({ apps, themes, version }: { apps: string[]; themes: string[]; version: string }): FsDir => ({
  bin: files(['cat', 'date', 'echo', 'ls', 'pwd', 'rm', 'sh']),
  boot: files(['vmlinuz']),
  dev: { null: '', soul: BINARY, tty0: BINARY },
  etc: {
    hostname: 'lok.computer',
    hosts: '127.0.0.1  localhost\n127.0.1.1  lok.computer',
    motd: 'Welcome to lok.computer.',
    'os-release': `NAME="lok.computer"\nVERSION="${version}"\nID=lok\nHOME_URL="https://lok.computer"`,
    passwd: 'root:x:0:0:root:/root:/bin/sh\nlok:x:1000:1000:lok:/home/lok:/bin/sh\nuser:x:1001:1001:visitor:/home/user:/bin/sh',
    'reasons-to-get-up.conf': '# checked every morning\ncoffee = yes\nsunlight = optional\ncat = insists',
  },
  home: {
    lok: {
      '.cache': { childhood: BINARY },
      '.config': { themes: files(themes, {}) },
      '.local': { share: { 'the-ideals-of-youth': BINARY } },
      Desktop: {},
      Documents: { 'notes.txt': 'water the plants\nanswer the guestbook', 'things-i-meant-to-finish': DENIED },
      Music: { 'the-song-that-was-playing-that-summer': BINARY },
      Pictures: { 'wallpaper.png': BINARY },
    },
    user: {
      '.history': LOCKED,
      Desktop: files(apps),
      Documents: { 'readme.txt': 'You are a guest here. Look around; `help` lists what the console can do.' },
    },
  },
  lib: {},
  proc: { version: `lok.computer version ${version} (a browser tab)` },
  root: DENIED,
  srv: { 'lok.computer': files(['index.html']) },
  sys: {},
  tmp: {},
  usr: {
    bin: files(['sudo']),
    lib: files(['libc.so.6']),
    share: { applications: files(apps), meaning: { 'of-existence': '' }, oneko: files(['oneko.gif']) },
  },
  var: { lib: { hope: 'still here' }, log: { syslog: LOCKED } },
});

/** The absolute, normalised path that `path` names from `cwd` (`~`, `.`, `..` and doubled slashes resolved). */
export const resolvePath = (cwd: string, path: string): string => {
  const from = path === '~' || path.startsWith('~/') ? `${HOME}/${path.slice(2)}` : path.startsWith('/') ? path : `${cwd}/${path}`;
  const parts: string[] = [];
  for (const part of from.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') parts.pop();
    else parts.push(part);
  }
  return `/${parts.join('/')}`;
};

/** The path as a prompt shows it: home is `~`. */
export const displayPath = (path: string): string =>
  path === HOME ? '~' : path.startsWith(`${HOME}/`) ? `~${path.slice(HOME.length)}` : path;

export type Lookup = { node: FsNode } | { error: 'missing' | 'denied' | 'notdir' };

/** What sits at an absolute path, or why it cannot be reached. */
export const lookup = (root: FsDir, path: string): Lookup => {
  let node: FsNode = root;
  for (const part of path.split('/').filter(Boolean)) {
    if (node === DENIED) return { error: 'denied' };
    if (!isDir(node)) return { error: 'notdir' };
    if (!Object.hasOwn(node, part)) return { error: 'missing' };
    node = node[part];
  }
  return { node };
};

export const FS_ERRORS = {
  missing: 'No such file or directory',
  denied: 'Permission denied',
  notdir: 'Not a directory',
} as const;

/** A directory's entries in `ls` order, directories marked with a slash; dot files only with `all`. */
export const listDir = (dir: FsDir, all = false): string[] =>
  Object.keys(dir)
    .filter((name) => all || !name.startsWith('.'))
    .sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }))
    .map((name) => (isDir(dir[name]) || dir[name] === DENIED ? `${name}/` : name));

/** The ways to finish a half-typed path, as whole words; a directory ends in a slash. */
export const completePath = (root: FsDir, cwd: string, partial: string): string[] => {
  const slash = partial.lastIndexOf('/');
  const base = slash >= 0 ? partial.slice(0, slash + 1) : '';
  const stem = partial.slice(slash + 1);
  const found = lookup(root, resolvePath(cwd, base || '.'));
  if (!('node' in found) || !isDir(found.node)) return [];
  return listDir(found.node, stem.startsWith('.'))
    .filter((name) => name.startsWith(stem))
    .map((name) => base + name);
};

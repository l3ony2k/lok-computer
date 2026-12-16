/**
 * The console's `rm` and `sudo`, answering the way GNU rm does. Nothing is ever removed: the
 * desktop has no files. The one line that does something is the old joke, and it is reached the
 * way it is on a real machine: `rm -rf /` is refused for want of permission, `sudo rm -rf /` by
 * the root failsafe, and `sudo rm -rf --no-preserve-root /` (or `sudo rm -rf /*`, which the
 * failsafe never sees) takes the system down. It is not listed anywhere.
 */

export interface ShellLine {
  level: 'log' | 'error';
  text: string;
}

export interface ShellResult {
  lines: ShellLine[];
  /** The root filesystem is going: the caller plays the removal and restarts into the panic. */
  destroy?: boolean;
}

const out = (...text: string[]): ShellLine[] => text.map((line) => ({ level: 'log', text: line }));
const err = (...text: string[]): ShellLine[] => text.map((line) => ({ level: 'error', text: line }));

const TRY_HELP = "Try 'rm --help' for more information.";

const RM_HELP = [
  'Usage: rm [OPTION]... [FILE]...',
  'Remove (unlink) the FILE(s).',
  '',
  '  -f, --force           ignore nonexistent files and arguments, never prompt',
  '  -r, -R, --recursive   remove directories and their contents recursively',
  '  -d, --dir             remove empty directories',
  '  -v, --verbose         explain what is being done',
  '      --no-preserve-root  do not treat \'/\' specially',
  '      --preserve-root   do not remove \'/\' (default)',
  '      --help            display this help and exit',
];

/** What lives at the top of the tree, for `/*`. */
const ROOT_ENTRIES = ['/bin', '/boot', '/dev', '/etc', '/home', '/lib', '/proc', '/root', '/sys', '/tmp', '/usr', '/var'];

const isRoot = (path: string) => /^\/+$/.test(path) || /^\/+\.$/.test(path);
const isRootGlob = (path: string) => /^\/+\*$/.test(path);

const runRm = (args: string[], asRoot: boolean): ShellResult => {
  let recursive = false;
  let force = false;
  let preserveRoot = true;
  const operands: string[] = [];
  let optionsDone = false;

  for (const arg of args) {
    if (optionsDone || arg === '-' || !arg.startsWith('-')) {
      operands.push(arg);
    } else if (arg === '--') {
      optionsDone = true;
    } else if (arg.startsWith('--')) {
      if (arg === '--help') return { lines: out(...RM_HELP) };
      if (arg === '--recursive') recursive = true;
      else if (arg === '--force') force = true;
      else if (arg === '--no-preserve-root') preserveRoot = false;
      else if (arg === '--preserve-root' || arg === '--preserve-root=all') preserveRoot = true;
      else if (arg === '--dir' || arg === '--verbose' || arg === '--one-file-system') continue;
      else return { lines: err(`rm: unrecognized option '${arg}'`, TRY_HELP) };
    } else {
      for (const flag of arg.slice(1)) {
        if (flag === 'r' || flag === 'R') recursive = true;
        else if (flag === 'f') force = true;
        else if (flag === 'd' || flag === 'v' || flag === 'i' || flag === 'I') continue;
        else return { lines: err(`rm: invalid option -- '${flag}'`, TRY_HELP) };
      }
    }
  }

  if (operands.length === 0) return { lines: err('rm: missing operand', TRY_HELP) };

  const lines: ShellLine[] = [];
  for (const operand of operands) {
    if (isRoot(operand)) {
      if (!recursive) lines.push(...err(`rm: cannot remove '${operand}': Is a directory`));
      else if (preserveRoot) {
        lines.push(...err(`rm: it is dangerous to operate recursively on '${operand}'`, 'rm: use --no-preserve-root to override this failsafe'));
      } else if (!asRoot) lines.push(...err(`rm: cannot remove '${operand}': Permission denied`));
      else return { lines, destroy: true };
    } else if (isRootGlob(operand)) {
      // The shell expands the glob, so rm never learns it was asked for the root.
      if (!recursive) lines.push(...err(...ROOT_ENTRIES.map((entry) => `rm: cannot remove '${entry}': Is a directory`)));
      else if (!asRoot) lines.push(...err(...ROOT_ENTRIES.map((entry) => `rm: cannot remove '${entry}': Permission denied`)));
      else return { lines, destroy: true };
    } else if (!force) {
      lines.push(...err(`rm: cannot remove '${operand}': No such file or directory`));
    }
  }
  return { lines };
};

/**
 * Runs `rm …` or `sudo …`; null when the line is neither, or is `sudo` before some other command
 * (the caller then runs `rest` as it would have without it).
 */
export const runShellLine = (line: string): ShellResult | { rest: string } | null => {
  const words = line.trim().split(/\s+/);
  let asRoot = false;
  if (words[0] === 'sudo') {
    asRoot = true;
    words.shift();
    if (words.length === 0) return { lines: err('usage: sudo [-u user] command') };
  }
  if (words[0] !== 'rm') return asRoot ? { rest: words.join(' ') } : null;
  const result = runRm(words.slice(1), asRoot);
  // The plain refusal is the failsafe's when root was not asked for either: permission comes first.
  if (!asRoot && result.lines.some((entry) => entry.text.startsWith('rm: it is dangerous'))) {
    const target = words.slice(1).find((word) => isRoot(word)) ?? '/';
    return { lines: err(`rm: cannot remove '${target}': Permission denied`) };
  }
  return result;
};

/** What a root filesystem says while it is being taken apart under a running system. */
export const DESTRUCTION_LINES: ShellLine[] = [
  ...err(
    "rm: cannot remove '/dev/pts/0': Operation not permitted",
    "rm: cannot remove '/dev/shm': Device or resource busy",
    "rm: cannot remove '/proc/1/task': Operation not permitted",
    "rm: cannot remove '/proc/sys/kernel': Operation not permitted",
    "rm: cannot remove '/sys/firmware/efi/efivars': Operation not permitted",
    "rm: cannot remove '/boot/efi': Device or resource busy",
  ),
  ...err(
    'lok-session: error while loading shared libraries: libc.so.6: cannot open shared object file: No such file or directory',
    'systemd[1]: Failed to start lok-desktop.service: No such file or directory',
    'Kernel panic - not syncing: Attempted to kill init! exitcode=0x00007f00',
  ),
];

import React, { useState, useEffect, useRef } from 'react';
import { createId } from '@/lib/id';
import { scrollIntoViewWithin } from '@/lib/utils';
import { useWindowActions, useWindowState } from '@/hooks/useWindowManager';
import { useApplicationLauncher } from '@/hooks/useApplicationLauncher';
import { useTheme } from '@/hooks/useTheme';
import { APPEARANCES, THEMES, THEME_IDS, isAppearance, isThemeId, supportsAppearance } from '@/lib/theme';
import { APP_LIST } from '@/config/apps';
import { MEDIA_PLAYER_TYPE, createMediaItem, createMediaRequest, isPlayableMedia, normalizeMediaUrl } from '@/apps/media/mediaLibrary';
import { WindowLayout } from '@/components/window/WindowLayout';
import { RETURNED_FROM_PANIC, compareSystemVersions, fetchSystemVersion, rebootIntoKernelPanic, rebootSystem, requestSystemUpdateCheck, SYSTEM_VERSION } from '@/lib/system';
import { usePersistedState } from '@/hooks/useStorage';
import { DESTRUCTION_LINES, runShellLine } from './rm';
import { completeLine } from './completion';
import { LOGO, systemRows } from './sysinfo';
import { BINARY, DENIED, FS_ERRORS, HOME, LOCKED, buildFs, completePath, displayPath, isDir, listDir, lookup, resolvePath } from './fs';

interface LogEntry {
  id: string;
  timestamp: string;
  message: unknown[];
  /** `command` is a line the visitor typed, shown behind the prompt it was typed at. */
  type: 'log' | 'error' | 'warn' | 'info' | 'command';
  /** Printed by a command the person ran, not by the app's own logging: shown whole, never folded. */
  reply?: boolean;
  /** The directory a `command` line was typed in: its prompt keeps showing it. */
  cwd?: string;
  /** `fastfetch`: the facts set beside the logo instead of a message. */
  fetch?: Array<[label: string, value: string]>;
  expanded?: boolean;
}

interface Command {
  name: string;
  description: string;
  /** The forms `help` lists, each with what it does; a command without any is listed by its name. */
  usage?: Array<[synopsis: string, does: string]>;
  /** A shell habit (ls, whoami, exit) that answers but is not listed by `help`. */
  unlisted?: boolean;
  action: (args?: string[]) => void;
}

interface LogItemProps {
  log: LogEntry;
  getLogColor: (type: LogEntry['type']) => string;
  formatMessage: (msgParts: unknown[]) => string;
}

// Highlight log prefixes with different colors
const highlightPrefix = (text: string): React.ReactNode => {
  // Match prefixes like [Cache], [API:X], [App:X], [Session], [Registry]
  const prefixMatch = text.match(/^(\[[^\]]+\])\s*/);
  if (!prefixMatch) return text;

  const prefix = prefixMatch[1];
  const rest = text.slice(prefixMatch[0].length);

  // Determine prefix color based on category
  let prefixClass = 'console-prefix-default';
  if (prefix.startsWith('[Cache]')) {
    prefixClass = 'console-prefix-cache';
  } else if (prefix.startsWith('[API:')) {
    prefixClass = 'console-prefix-api';
  } else if (prefix.startsWith('[App:')) {
    prefixClass = 'console-prefix-app';
  } else if (prefix.startsWith('[Session]')) {
    prefixClass = 'console-prefix-session';
  } else if (prefix.startsWith('[Registry]')) {
    prefixClass = 'console-prefix-registry';
  }

  return (
    <>
      <span className={prefixClass}>{prefix}</span>
      {' '}{rest}
    </>
  );
};

const FOLD_SHOWN_LINES = 10;

/** Lines kept in the scrollback; older ones fall off the top, as in a terminal. */
const MAX_SCROLLBACK = 1000;

/** The shell prompt, before the line being typed and before each line that was. */
/** The prompt in a directory, shown as a shell shows it (`~` for home). */
const promptAt = (cwd: string) => `user@lok.computer:${displayPath(cwd)}$`;

/** The eight terminal colours fastfetch ends on. */
const FETCH_PALETTE = ['#000000', '#cc0000', '#4e9a06', '#c4a000', '#3465a4', '#75507b', '#06989a', '#d3d7cf'];

const LogItem: React.FC<LogItemProps> = ({ log, getLogColor, formatMessage }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const displayMessage = formatMessage(log.message);
  const lines = displayMessage.split('\n');
  // Fold only when more than three lines would be hidden; folding away one
  // to three lines saves nothing.
  const isLong = !log.reply && lines.length > FOLD_SHOWN_LINES + 3;

  const content = isLong && !isExpanded
    ? lines.slice(0, FOLD_SHOWN_LINES).join('\n') + '\n...'
    : displayMessage;

  // Highlight the first line's prefix
  const firstNewline = content.indexOf('\n');
  const firstLine = firstNewline >= 0 ? content.slice(0, firstNewline) : content;
  const restLines = firstNewline >= 0 ? content.slice(firstNewline) : '';

  if (log.fetch) {
    return (
      <div className="console-fetch">
        <pre className="console-fetch-logo" aria-hidden="true">{LOGO.join('\n')}</pre>
        <div className="console-fetch-facts">
          <div><span className="console-fetch-label">user</span>@<span className="console-fetch-label">lok.computer</span></div>
          <div aria-hidden="true">-----------------</div>
          {log.fetch.map(([label, value]) => (
            <div key={label}><span className="console-fetch-label">{label}</span>: {value}</div>
          ))}
          <div className="console-fetch-palette" aria-hidden="true">
            {FETCH_PALETTE.map((color) => <span key={color} style={{ background: color }} />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`console-line ${getLogColor(log.type)}`}>
      <div className="flex-1 overflow-hidden min-w-0">
        <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">
          {log.type === 'command' && <span className="console-command-prompt">{promptAt(log.cwd ?? HOME)} </span>}
          {highlightPrefix(firstLine)}{restLines}
        </span>
        {isLong && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="console-expand block text-xs mt-1 focus:outline-none underline decoration-dotted"
          >
            {isExpanded ? 'Show less' : `Show ${lines.length - FOLD_SHOWN_LINES} more ${lines.length - FOLD_SHOWN_LINES === 1 ? 'line' : 'lines'}...`}
          </button>
        )}
      </div>
      <span className="console-timestamp select-none text-xs shrink-0">{log.timestamp}</span>
    </div>
  );
};

const HISTORY_KEY = 'console:history';
const HISTORY_LIMIT = 200;

const normalizeHistory = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string').slice(-HISTORY_LIMIT) : [];

/** Two aligned columns, as `ls -l` or a help page sets them. */
const columns = (rows: Array<[string, string]>, indent = ''): string => {
  const width = Math.max(...rows.map(([left]) => left.length)) + 2;
  return rows.map(([left, right]) => `${indent}${left.padEnd(width)}${right}`.trimEnd()).join('\n');
};

/** The remark after a panic is made once a page load, however often the console is opened. */
let panicRemarked = false;

export interface ConsoleAppProps {
  /** A command the window opens already running; only `logs` (Config › Debug hands it over). */
  run?: string;
}

export const ConsoleApp: React.FC<ConsoleAppProps> = ({ run }) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [command, setCommand] = useState('');
  // What was typed before is kept between visits, as a shell keeps its history file.
  const [commandHistory, setCommandHistory] = usePersistedState<string[]>({
    key: HISTORY_KEY,
    defaultValue: [],
    normalize: normalizeHistory,
  });
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isDeleting, setIsDeleting] = useState(false);
  const consoleEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { windows } = useWindowState();
  const { closeWindow } = useWindowActions();
  const openApplication = useApplicationLauncher();
  const { theme, appearance, colorScheme, setTheme, setAppearance } = useTheme();

  // What fastfetch reads, in refs: it also runs from the mount effect, which sees the first render only.
  const windowsRef = useRef(windows);
  windowsRef.current = windows;
  const themeRef = useRef({ theme, colorScheme });
  themeRef.current = { theme, colorScheme };

  // Focus the prompt without scrolling: a bare focus() walks every ancestor and
  // once clipped this window's title bar (see the README development log).
  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  // Follow the newest line, scrolling only the log pane.
  useEffect(() => {
    scrollIntoViewWithin(consoleEndRef.current, { block: 'end' });
  }, [logs]);

  // The app's own logging reaches the screen only while `logs` follows it, as `tail -f` would;
  // otherwise it would cut through what the commands print. Ctrl+C ends it.
  // The working directory, in a ref as well so a line echoed in the same tick as `cd` reads the new one.
  const [cwd, setCwdState] = useState(HOME);
  const cwdRef = useRef(HOME);
  const setCwd = (path: string) => {
    cwdRef.current = path;
    setCwdState(path);
  };
  const fsRoot = useRef(buildFs({ apps: APP_LIST.map((app) => app.name), themes: [...THEME_IDS], version: SYSTEM_VERSION })).current;

  const [isFollowing, setIsFollowing] = useState(false);
  const following = useRef(false);
  const follow = (on: boolean) => {
    following.current = on;
    setIsFollowing(on);
  };

  /** Prints what a command has to say. Never folded, and shown whatever the debug setting. */
  const print = (level: Exclude<LogEntry['type'], 'command'>, ...lines: string[]) => {
    setLogs((prev) => [...prev.slice(-(MAX_SCROLLBACK - 1)), {
      id: createId(),
      timestamp: new Date().toLocaleTimeString(),
      message: [lines.join('\n')],
      type: level,
      reply: true,
    }]);
  };
  const say = (...lines: string[]) => print('log', ...lines);
  /** `command: what went wrong`, and the usage under it when the form was wrong. */
  const fail = (command: string, reason: string, usage?: string) =>
    print('error', `${command}: ${reason}`, ...(usage ? [`usage: ${usage}`] : []));

  const screenRef = useRef<HTMLDivElement>(null);
  /** The machine, as fastfetch would report it: a browser tab. */
  const fetchSystem = () => {
    const font = screenRef.current ? getComputedStyle(screenRef.current).fontFamily.split(',')[0].replace(/["']/g, '').trim() : '';
    const size = screenRef.current ? parseFloat(getComputedStyle(screenRef.current).fontSize) : 0;
    setLogs((prev) => [...prev.slice(-(MAX_SCROLLBACK - 1)), {
      id: createId(),
      timestamp: new Date().toLocaleTimeString(),
      message: [],
      type: 'log',
      reply: true,
      fetch: systemRows({
        version: SYSTEM_VERSION,
        userAgent: navigator.userAgent,
        kernel: `React ${React.version}`,
        uptimeMs: performance.now(),
        apps: APP_LIST.length,
        windows: windowsRef.current.length,
        width: window.innerWidth,
        height: window.innerHeight,
        scale: window.devicePixelRatio,
        theme: THEMES[themeRef.current.theme].name,
        scheme: themeRef.current.colorScheme,
        font: font ? `${font} (${size}px)` : 'monospace',
        locale: navigator.language,
      }),
    }]);
  };

  const findApp = (name: string) => APP_LIST.find((app) => app.name.toLowerCase() === name.toLowerCase());

  const openApp = (command: string, name: string | undefined, usage: string) => {
    if (!name) return fail(command, 'missing application name', usage);
    const app = findApp(name);
    if (!app) return fail(command, `no application named '${name}'`);
    openApplication(app.componentType);
  };

  const helpRows = (cmd: Command): Array<[string, string]> => cmd.usage ?? [[cmd.name, cmd.description]];

  const commands: Record<string, Command> = {
    help: {
      name: 'help',
      description: 'Show this list, or one command',
      usage: [
        ['help', 'Show this list'],
        ['help <command>', 'Show the forms of one command'],
      ],
      action: (args) => {
        const topic = args?.[0]?.toLowerCase();
        if (topic) {
          const cmd = commands[topic];
          if (!cmd || cmd.unlisted) return fail('help', `no help topics match '${topic}'`);
          return say(columns(helpRows(cmd)));
        }
        say(
          `lok.computer console, version ${SYSTEM_VERSION}`,
          'Usage: command [arguments]',
          '',
          columns(Object.values(commands).filter((cmd) => !cmd.unlisted).flatMap(helpRows), '  '),
          '',
          'Keys: Tab completes, Up and Down recall, Ctrl+C cancels, Ctrl+L clears.',
        );
      }
    },
    clear: {
      name: 'clear',
      description: 'Clear the screen',
      action: () => setLogs([])
    },
    logs: {
      name: 'logs',
      description: 'Follow the system log; Ctrl+C stops',
      action: (args) => {
        if (args?.some((arg) => arg !== '-f')) return fail('logs', `unknown option '${args.find((arg) => arg !== '-f')}'`, 'logs');
        say('logs: following the system log; Ctrl+C stops');
        follow(true);
      }
    },
    apps: {
      name: 'apps',
      description: 'List, open and close applications',
      usage: [
        ['apps', 'List the applications'],
        ['apps open <app>', 'Open an application'],
        ['apps close <app>', 'Close an open window'],
      ],
      action: (args) => {
        const subCommand = args?.[0]?.toLowerCase();
        const appName = args?.slice(1).join(' ');

        switch (subCommand) {
          case undefined:
          case 'list': {
            const open = new Set(windows.map((w) => w.title.toLowerCase()));
            say(columns(APP_LIST.map((app) => [app.name, open.has(app.name.toLowerCase()) ? 'open' : ''])));
            break;
          }
          case 'open':
            openApp('apps', appName, 'apps open <app>');
            break;
          case 'close': {
            if (!appName) return fail('apps', 'missing window name', 'apps close <app>');
            const windowToClose = windows.find((w) => w.title.toLowerCase() === appName.toLowerCase());
            if (!windowToClose) return fail('apps', `no open window named '${appName}'`);
            closeWindow(windowToClose.id);
            break;
          }
          default:
            fail('apps', `unknown subcommand '${subCommand}'`, 'apps [list | open <app> | close <app>]');
        }
      }
    },
    open: {
      name: 'open',
      description: 'Open an application',
      unlisted: true,
      action: (args) => openApp('open', args?.join(' '), 'open <app>')
    },
    play: {
      name: 'play',
      description: 'Play audio or video in Media',
      usage: [['play <url>', 'Play an audio or video address in Media']],
      action: (args) => {
        const typed = args?.join(' ').trim() ?? '';
        if (!typed) return fail('play', 'missing address', 'play <url>');
        // A bare word is not an address: it needs a scheme or a dot.
        const url = /^[a-z][a-z0-9+.-]*:\/\/|\./i.test(typed) ? normalizeMediaUrl(typed) : null;
        if (!url) return fail('play', `'${typed}' is not an address`);
        if (!isPlayableMedia(url)) print('warn', 'play: no audio or video extension; trying it anyway');
        openApplication(MEDIA_PLAYER_TYPE, {
          props: { request: createMediaRequest([createMediaItem(url, { origin: 'url' })]) },
        });
      }
    },
    theme: {
      name: 'theme',
      description: 'Show or change the theme',
      usage: [
        ['theme', 'Show the theme in use'],
        ['theme list', 'List the themes'],
        ['theme set <theme>', 'Switch to a theme'],
        [`theme mode <${APPEARANCES.join('|')}>`, 'Choose light, dark or the system setting'],
        ['theme toggle', 'Switch between light and dark'],
      ],
      action: (args) => {
        const subCommand = args?.[0]?.toLowerCase();
        const value = args?.[1]?.toLowerCase();
        const singlePalette = () => say(`theme: ${THEMES[theme].name} has one palette; the choice applies to themes with light and dark`);

        switch (subCommand) {
          case undefined:
          case 'get':
            say(columns([
              ['theme', `${theme} (${THEMES[theme].name})`],
              ['appearance', appearance === colorScheme ? appearance : `${appearance} (${colorScheme} now)`],
            ]));
            break;
          case 'list':
            say(columns(THEME_IDS.map((id) => [`${id === theme ? '*' : ' '} ${id}`, THEMES[id].tagline])));
            break;
          case 'set':
            if (!value) return fail('theme', 'missing theme name', 'theme set <theme>');
            if (!isThemeId(value)) return fail('theme', `no theme named '${value}'`);
            setTheme(value).catch(() => fail('theme', `'${value}' could not be loaded`));
            break;
          case 'mode':
            if (!value) return fail('theme', 'missing appearance', `theme mode <${APPEARANCES.join('|')}>`);
            if (!isAppearance(value)) return fail('theme', `no appearance named '${value}'`);
            setAppearance(value);
            if (!supportsAppearance(theme)) singlePalette();
            break;
          case 'toggle':
            setAppearance(colorScheme === 'dark' ? 'light' : 'dark');
            if (!supportsAppearance(theme)) singlePalette();
            break;
          default:
            fail('theme', `unknown subcommand '${subCommand}'`, 'theme [list | set <theme> | mode <appearance> | toggle]');
        }
      }
    },
    status: {
      name: 'status',
      description: 'Show the system status',
      action: () => {
        say(columns([
          ['system', `lok.computer ${SYSTEM_VERSION}`],
          ['time', new Date().toLocaleString()],
          ['theme', `${theme}, ${colorScheme}`],
          ['apps', String(APP_LIST.length)],
          ['windows', windows.length ? `${windows.length}: ${windows.map((w) => w.title).join(', ')}` : '0'],
        ]));
      }
    },
    version: {
      name: 'version',
      description: 'Show the system version',
      action: () => say(`lok.computer ${SYSTEM_VERSION}`)
    },
    update: {
      name: 'update',
      description: 'Check for a system update',
      action: () => {
        fetchSystemVersion()
          .then((manifest) => {
            if (compareSystemVersions(manifest.version) > 0) {
              say(`update: version ${manifest.version} is available (running ${SYSTEM_VERSION})`);
              // The notification carries the button that installs it.
              requestSystemUpdateCheck();
            } else {
              say(`update: ${SYSTEM_VERSION} is the newest version`);
            }
          })
          .catch(() => fail('update', 'could not reach the update server'));
      }
    },
    reboot: {
      name: 'reboot',
      description: 'Restart the system; open windows are closed',
      action: () => void rebootSystem('console reboot command')
    },

    // Shell habits: they answer as a shell would, and `help` leaves them out.
    man: {
      name: 'man',
      description: 'Show the forms of one command',
      unlisted: true,
      action: (args) => {
        const topic = args?.[0]?.toLowerCase();
        if (!topic) return say('What manual page do you want?', 'For example, try \'man theme\'.');
        const cmd = commands[topic];
        if (!cmd || cmd.unlisted) return print('error', `No manual entry for ${topic}`);
        say(columns(helpRows(cmd)));
      }
    },
    ls: {
      name: 'ls',
      description: 'List a directory',
      unlisted: true,
      action: (args = []) => {
        const flags = args.filter((arg) => arg.startsWith('-')).join('');
        const targets = args.filter((arg) => !arg.startsWith('-'));
        const all = flags.includes('a');
        const long = flags.includes('l');
        const format = (names: string[], dir?: Record<string, unknown>) =>
          long
            ? names.map((name) => `${name.endsWith('/') ? 'drwxr-xr-x' : dir?.[name] === BINARY ? '-rwxr-xr-x' : '-rw-r--r--'}  ${name}`).join('\n')
            : names.join('  ');
        for (const target of targets.length ? targets : ['.']) {
          const found = lookup(fsRoot, resolvePath(cwdRef.current, target));
          if ('error' in found) print('error', `ls: cannot access '${target}': ${FS_ERRORS[found.error]}`);
          else if (found.node === DENIED) print('error', `ls: cannot open directory '${target}': ${FS_ERRORS.denied}`);
          else if (!isDir(found.node)) say(format([target]));
          else {
            const names = listDir(found.node, all);
            if (targets.length > 1) say(`${target}:`);
            if (names.length) say(format(names, found.node));
          }
        }
      }
    },
    cd: {
      name: 'cd',
      description: 'Change the directory',
      unlisted: true,
      action: (args = []) => {
        const target = args[0] ?? '~';
        const path = resolvePath(cwdRef.current, target);
        const found = lookup(fsRoot, path);
        if ('error' in found) print('error', `cd: ${target}: ${FS_ERRORS[found.error]}`);
        else if (found.node === DENIED) print('error', `cd: ${target}: ${FS_ERRORS.denied}`);
        else if (!isDir(found.node)) print('error', `cd: ${target}: ${FS_ERRORS.notdir}`);
        else setCwd(path);
      }
    },
    cat: {
      name: 'cat',
      description: 'Print a file',
      unlisted: true,
      action: (args = []) => {
        if (args.length === 0) return fail('cat', 'missing file operand', 'cat <file>');
        for (const target of args) {
          const found = lookup(fsRoot, resolvePath(cwdRef.current, target));
          if ('error' in found) print('error', `cat: ${target}: ${FS_ERRORS[found.error]}`);
          else if (found.node === DENIED || isDir(found.node)) print('error', `cat: ${target}: Is a directory`);
          else if (found.node === LOCKED) print('error', `cat: ${target}: ${FS_ERRORS.denied}`);
          else if (found.node === BINARY) print('error', `cat: ${target}: cannot print a binary file`);
          else if (found.node) say(found.node);
        }
      }
    },
    pwd: { name: 'pwd', description: 'Print the directory', unlisted: true, action: () => say(cwdRef.current) },
    fastfetch: { name: 'fastfetch', description: 'Show the system at a glance', action: () => fetchSystem() },
    neofetch: { name: 'neofetch', description: 'Show the system at a glance', unlisted: true, action: () => fetchSystem() },
    whoami: { name: 'whoami', description: 'Print the user', unlisted: true, action: () => say('user') },
    hostname: { name: 'hostname', description: 'Print the host', unlisted: true, action: () => say('lok.computer') },
    date: { name: 'date', description: 'Print the date', unlisted: true, action: () => say(new Date().toString()) },
    echo: { name: 'echo', description: 'Print the arguments', unlisted: true, action: (args) => say((args ?? []).join(' ')) },
    history: {
      name: 'history',
      description: 'List what was typed',
      unlisted: true,
      action: () => say(commandHistory.map((line, index) => `${String(index + 1).padStart(5)}  ${line}`).join('\n'))
    },
    exit: {
      name: 'exit',
      description: 'Close the console',
      unlisted: true,
      action: () => {
        const self = windows.find((w) => w.componentType === 'Console');
        if (self) closeWindow(self.id);
      }
    },
  };

  useEffect(() => {
    const originalConsoleLog = console.log;
    const originalConsoleError = console.error;
    const originalConsoleWarn = console.warn;
    const originalConsoleInfo = console.info;

    const originals = { log: originalConsoleLog, error: originalConsoleError, warn: originalConsoleWarn, info: originalConsoleInfo };
    const captureLog = (type: Exclude<LogEntry['type'], 'command'>, ...args: unknown[]) => {
      if (following.current) {
        setLogs(prevLogs => [
          ...prevLogs.slice(-(MAX_SCROLLBACK - 1)),
          { id: createId(), timestamp: new Date().toLocaleTimeString(), message: args, type },
        ]);
      }
      // Keep the browser console's own level so errors still show as errors there.
      originals[type].apply(console, args);
    };

    console.log = (...args) => captureLog('log', ...args);
    console.error = (...args) => captureLog('error', ...args);
    console.warn = (...args) => captureLog('warn', ...args);
    console.info = (...args) => captureLog('info', ...args);

    fetchSystem();
    say('Type "help" for the commands.');
    // Back from the panic screen (and the song): the console has a word about it, once.
    if (RETURNED_FROM_PANIC && !panicRemarked) {
      panicRemarked = true;
      print('warn', 'System restored from the rickroll. Nothing was lost.');
      say('That was fun. Please never run that on a computer of your own.');
    }
    // Opened to watch the log: the command is on screen as if typed, and already running.
    if (run === 'logs') {
      echoLine('logs');
      say('logs: following the system log; Ctrl+C stops');
      follow(true);
    }

    return () => {
      console.log = originalConsoleLog;
      console.error = originalConsoleError;
      console.warn = originalConsoleWarn;
      console.info = originalConsoleInfo;
    };
  }, []);

  const formatMessage = (msgParts: unknown[]) => {
    return msgParts.map(part => {
      if (typeof part === 'object') {
        try {
          return JSON.stringify(part, null, 2);
        } catch {
          return '[Unserializable Object]';
        }
      }
      return String(part);
    }).join(' ');
  };

  const getLogColor = (type: LogEntry['type']) => {
    switch (type) {
      case 'error':
        return 'console-log-error';
      case 'warn':
        return 'console-log-warn';
      case 'info':
        return 'console-log-info';
      case 'command':
        return 'console-log-command';
      default:
        return 'console-log-default';
    }
  };

  // The root filesystem goes, a line at a time, and the system restarts into its panic screen.
  const destroySystem = () => {
    setIsDeleting(true);
    const step = (i: number) => {
      if (i >= DESTRUCTION_LINES.length) {
        setTimeout(() => void rebootIntoKernelPanic(), 1500);
        return;
      }
      const line = DESTRUCTION_LINES[i];
      setTimeout(() => {
        print(line.level, line.text);
        step(i + 1);
      }, line.wait);
    };
    step(0);
  };

  /** Leaves a typed line in the scrollback behind its prompt. */
  const echoLine = (text: string) => {
    // Read now: the state update runs later, after a `cd` on this very line has moved on.
    const typedIn = cwdRef.current;
    setLogs((prev) => [...prev.slice(-(MAX_SCROLLBACK - 1)), {
      id: createId(),
      timestamp: new Date().toLocaleTimeString(),
      message: [text],
      type: 'command',
      cwd: typedIn,
    }]);
  };

  /** Ends a following `logs` the way Ctrl+C does, and gives the prompt back. */
  const stopFollowing = () => {
    follow(false);
    say('^C');
    inputRef.current?.focus({ preventScroll: true });
  };

  const handleCommand = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // A following `logs` holds the terminal: only Ctrl+C gets through, and gives the prompt back.
    if (following.current) {
      if (e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        stopFollowing();
      } else if (!e.metaKey) {
        e.preventDefault();
      }
      return;
    }
    // The shell's own keys: Ctrl+C drops the line, Ctrl+L clears the screen, Tab completes a command name.
    if (e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'c' && e.currentTarget.selectionStart === e.currentTarget.selectionEnd) {
      e.preventDefault();
      echoLine(`${command}^C`);
      setCommand('');
      setHistoryIndex(-1);
      return;
    }
    if (e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      setLogs([]);
      return;
    }
    if (e.key === 'Tab' && !e.shiftKey && command.trim()) {
      e.preventDefault();
      const completion = completeLine(command, {
        commands: Object.keys(commands).filter((name) => !commands[name].unlisted),
        apps: APP_LIST.map((app) => app.name),
        openWindows: windows.map((w) => w.title),
        themes: [...THEME_IDS],
        appearances: [...APPEARANCES],
        paths: (partial) => completePath(fsRoot, cwdRef.current, partial),
      });
      if (completion.choices.length > 0) {
        echoLine(command);
        say(completion.choices.join('  '));
      } else {
        setCommand(completion.line);
      }
      return;
    }

    if (e.key === 'Enter') {
      const trimmedCommand = command.trim();
      // An empty line still takes a line, as in a shell.
      echoLine(trimmedCommand);
      if (!trimmedCommand) {
        setCommand('');
        return;
      }
      setCommandHistory(prev => (prev[prev.length - 1] === trimmedCommand ? prev : [...prev, trimmedCommand].slice(-HISTORY_LIMIT)));
      setHistoryIndex(-1);
      setCommand('');

      // rm and sudo answer as a shell would (rm.ts); `sudo` before anything else runs it as usual.
      const shell = runShellLine(trimmedCommand, { root: fsRoot, cwd: cwdRef.current });
      if (shell && 'lines' in shell) {
        for (const line of shell.lines) print(line.level, line.text);
        if (shell.destroy) destroySystem();
        return;
      }
      const [cmdName, ...args] = (shell ? shell.rest : trimmedCommand).split(/\s+/);
      const cmd = commands[cmdName.toLowerCase()];

      if (cmd) {
        try {
          cmd.action(args);
        } catch (err) {
          fail(cmdName, err instanceof Error ? err.message : String(err));
        }
      } else {
        print('error', `${shell ? 'sudo: ' : ''}${cmdName}: command not found`);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length > 0) {
        const newIndex = historyIndex === -1 ? commandHistory.length - 1 : Math.max(0, historyIndex - 1);
        setHistoryIndex(newIndex);
        setCommand(commandHistory[newIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex !== -1) {
        const newIndex = historyIndex + 1;
        if (newIndex >= commandHistory.length) {
          setHistoryIndex(-1);
          setCommand('');
        } else {
          setHistoryIndex(newIndex);
          setCommand(commandHistory[newIndex]);
        }
      }
    }
  };

  // A click on the terminal goes to the prompt, as in a real one; a drag that selected text is left alone.
  const focusPrompt = (event: React.MouseEvent) => {
    if ((event.target as Element).closest('button, a, input')) return;
    if (window.getSelection()?.toString()) return;
    inputRef.current?.focus({ preventScroll: true });
  };

  return (
    <WindowLayout hasPadding={false} className="console-layout font-mono text-sm">
      <div ref={screenRef} className="console-screen min-h-full" onMouseUp={focusPrompt}>
        {logs.map((log) => (
          <LogItem key={log.id} log={log} getLogColor={getLogColor} formatMessage={formatMessage} />
        ))}
        {/* The prompt is the last line of the output and scrolls with it; a running command has none. */}
        {!isDeleting && (
          <label className="console-line console-command-row">
            {!isFollowing && <span className="console-command-prompt shrink-0">{promptAt(cwd)}</span>}
            <input
              ref={inputRef}
              type="text"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              onKeyDown={handleCommand}
              aria-label={isFollowing ? 'Following the system log; Control C stops' : 'Command'}
              autoCapitalize="off"
              autoComplete="off"
              enterKeyHint="go"
              autoCorrect="off"
              spellCheck={false}
              className="console-command-input bg-transparent flex-1 min-w-0 focus:outline-none"
            />
            {/* Ctrl+C for a finger: a phone's keyboard has no Control key. */}
            {isFollowing && (
              <button type="button" className="console-stop shrink-0" aria-label="Stop following the log" onClick={stopFollowing}>^C</button>
            )}
          </label>
        )}
        <div ref={consoleEndRef} />
      </div>
    </WindowLayout>
  );
};

export default ConsoleApp;

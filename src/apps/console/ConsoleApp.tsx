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
import { RETURNED_FROM_PANIC, rebootIntoKernelPanic, rebootSystem, requestSystemUpdateCheck, SYSTEM_VERSION } from '@/lib/system';
import { usePersistedState } from '@/hooks/useStorage';
import { DESTRUCTION_LINES, runShellLine } from './rm';
import { completeLine } from './completion';

interface LogEntry {
  id: string;
  timestamp: string;
  message: unknown[];
  /** `command` is a line the visitor typed, shown behind the prompt it was typed at. */
  type: 'log' | 'error' | 'warn' | 'info' | 'command';
  /** Printed by a command the person ran, not by the app's own logging: shown whole, never folded. */
  reply?: boolean;
  expanded?: boolean;
}

interface Command {
  name: string;
  description: string;
  /** The forms `help` lists, each with what it does; a command without any is listed by its name. */
  usage?: Array<[synopsis: string, does: string]>;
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
const PROMPT = 'user@lok.computer:~$';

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

  return (
    <div className={`console-line ${getLogColor(log.type)}`}>
      <div className="flex-1 overflow-hidden min-w-0">
        <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">
          {log.type === 'command' && <span className="console-command-prompt">{PROMPT} </span>}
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

/** True while a typed command runs, so what it prints can be told from the app's own logging. */
let answering = false;

/** The remark after a panic is made once a page load, however often the console is opened. */
let panicRemarked = false;

export const ConsoleApp: React.FC = () => {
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

  // Focus the prompt without scrolling: a bare focus() walks every ancestor and
  // once clipped this window's title bar (see the README development log).
  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  // Follow the newest line, scrolling only the log pane.
  useEffect(() => {
    scrollIntoViewWithin(consoleEndRef.current, { block: 'end' });
  }, [logs]);

  const commands: Record<string, Command> = {
    help: {
      name: 'help',
      description: 'Show this list',
      action: () => {
        const rows = Object.values(commands).flatMap((cmd) => cmd.usage ?? [[cmd.name, cmd.description] as [string, string]]);
        const width = Math.max(...rows.map(([synopsis]) => synopsis.length)) + 3;
        console.log([
          `lok.computer console, version ${SYSTEM_VERSION}`,
          'Usage: command [arguments]',
          '',
          ...rows.map(([synopsis, does]) => `  ${synopsis.padEnd(width)}${does}`),
          '',
          'Keys: Tab completes, Up and Down recall, Ctrl+C cancels, Ctrl+L clears.',
        ].join('\n'));
      }
    },
    clear: {
      name: 'clear',
      description: 'Clear the screen',
      action: () => setLogs([])
    },
    apps: {
      name: 'apps',
      description: 'List, open and close applications',
      usage: [
        ['apps list', 'List the applications'],
        ['apps open <app>', 'Open an application'],
        ['apps close <app>', 'Close an open window'],
      ],
      action: (args?: string[]) => {
        const subCommand = args?.[0]?.toLowerCase();
        const appName = args?.slice(1).join(' ');

        switch (subCommand) {
          case 'list':
            console.info('Available apps:', APP_LIST.map(app => `\n- ${app.name}`).join(''));
            break;
          case 'open': {
            if (!appName) {
              console.error('Usage: apps open <app name>');
              return;
            }
            const appToOpen = APP_LIST.find(app => app.name.toLowerCase() === appName.toLowerCase());
            if (appToOpen) {
              openApplication(appToOpen.componentType);
              console.info(`Opened ${appToOpen.name}`);
            } else {
              console.error(`App "${appName}" not found`);
            }
            break;
          }
          case 'close': {
            if (!appName) {
              console.error('Usage: apps close <app name>');
              return;
            }
            const windowToClose = windows.find(w => w.title.toLowerCase() === appName.toLowerCase());
            if (windowToClose) {
              closeWindow(windowToClose.id);
              console.info(`Closed ${windowToClose.title}`);
            } else {
              console.error(`No open window found for "${appName}"`);
            }
            break;
          }
          default:
            console.error('Usage: apps [list|open|close] [app]');
        }
      }
    },
    play: {
      name: 'play',
      description: 'Play audio or video in Media',
      usage: [
        ['play <url>', 'Play an audio or video address in Media'],
      ],
      action: (args?: string[]) => {
        const url = normalizeMediaUrl(args?.join(' ') ?? '');
        if (!url) {
          console.error('Usage: play <audio or video URL>');
          return;
        }
        if (!isPlayableMedia(url)) console.warn('No audio or video extension found; trying it anyway.');
        openApplication(MEDIA_PLAYER_TYPE, {
          props: { request: createMediaRequest([createMediaItem(url, { origin: 'url' })]) },
        });
        console.info(`Playing ${url}`);
      }
    },
    theme: {
      name: 'theme',
      description: 'Show or change the theme',
      usage: [
        ['theme', 'Show the theme in use'],
        ['theme list', 'List the themes'],
        ['theme set <theme>', 'Switch to a theme'],
        ['theme mode <light|dark|system>', 'Choose light, dark or the system setting'],
        ['theme toggle', 'Switch between light and dark'],
      ],
      action: (args?: string[]) => {
        const subCommand = args?.[0]?.toLowerCase();
        const value = args?.[1]?.toLowerCase();

        switch (subCommand) {
          case undefined:
          case 'get':
            console.info('Current theme:', { theme, appearance, colorScheme });
            break;
          case 'list':
            console.info('Available themes:', THEME_IDS
              .map((id) => `\n- ${id}${id === theme ? ' (active)' : ''}: ${THEMES[id].tagline}`)
              .join(''));
            break;
          case 'set':
            if (!isThemeId(value)) {
              console.error(`Usage: theme set [${THEME_IDS.join('|')}]`);
              return;
            }
            setTheme(value)
              .then(() => console.info(`Theme set to: ${THEMES[value].name}`))
              .catch(() => console.error(`Theme ${value} could not be loaded`));
            break;
          case 'mode':
            if (!isAppearance(value)) {
              console.error(`Usage: theme mode [${APPEARANCES.join('|')}]`);
              return;
            }
            setAppearance(value);
            console.info(supportsAppearance(theme)
              ? `Appearance set to: ${value}`
              : `Appearance set to: ${value} (applies to themes with light and dark modes)`);
            break;
          case 'toggle': {
            const next = colorScheme === 'dark' ? 'light' : 'dark';
            setAppearance(next);
            console.info(supportsAppearance(theme)
              ? `Appearance toggled to: ${next}`
              : `${THEMES[theme].name} has a single palette; appearance saved as ${next}`);
            break;
          }
          default:
            console.error('Usage: theme [get|list|set|mode|toggle] [value]');
        }
      }
    },
    status: {
      name: 'status',
      description: 'Show the system status',
      action: () => {
        console.info('System Status:', {
          time: new Date().toLocaleString(),
          theme,
          appearance,
          openWindows: windows.length,
          apps: APP_LIST.length,
          windowTitles: windows.map(w => w.title)
        });
      }
    },
    version: {
      name: 'version',
      description: 'Show the system version',
      action: () => console.info(`lok.computer v${SYSTEM_VERSION}`)
    },
    update: {
      name: 'update',
      description: 'Check for a system update',
      action: () => requestSystemUpdateCheck()
    },
    reboot: {
      name: 'reboot',
      description: 'Restart the system; open windows are closed',
      action: () => void rebootSystem('console reboot command')
    }
  };

  useEffect(() => {
    const originalConsoleLog = console.log;
    const originalConsoleError = console.error;
    const originalConsoleWarn = console.warn;
    const originalConsoleInfo = console.info;

    const originals = { log: originalConsoleLog, error: originalConsoleError, warn: originalConsoleWarn, info: originalConsoleInfo };
    const captureLog = (type: Exclude<LogEntry['type'], 'command'>, ...args: unknown[]) => {
      // Read now: the updater below runs later, after the command has returned.
      const reply = answering;
      setLogs(prevLogs => [
        ...prevLogs.slice(-(MAX_SCROLLBACK - 1)),
        {
          id: createId(),
          timestamp: new Date().toLocaleTimeString(),
          message: args,
          type: type,
          reply,
          expanded: false
        },
      ]);
      // Keep the browser console's own level so errors still show as errors there.
      originals[type].apply(console, args);
    };

    console.log = (...args) => captureLog('log', ...args);
    console.error = (...args) => captureLog('error', ...args);
    console.warn = (...args) => captureLog('warn', ...args);
    console.info = (...args) => captureLog('info', ...args);

    // Initial welcome message
    console.info('lok.computer console');
    console.log('Type "help" for available commands.');
    // Back from the panic screen (and the song): the console has a word about it, once.
    if (RETURNED_FROM_PANIC && !panicRemarked) {
      panicRemarked = true;
      console.warn('System restored from the rickroll. Nothing was lost.');
      console.log('That was fun. Please never run that on a computer of your own.');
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
        console[line.level](line.text);
        step(i + 1);
      }, line.wait);
    };
    step(0);
  };

  /** Leaves a typed line in the scrollback behind its prompt. */
  const echoLine = (text: string) => {
    setLogs((prev) => [...prev.slice(-(MAX_SCROLLBACK - 1)), {
      id: createId(),
      timestamp: new Date().toLocaleTimeString(),
      message: [text],
      type: 'command',
    }]);
  };

  const handleCommand = (e: React.KeyboardEvent<HTMLInputElement>) => {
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
        commands: Object.keys(commands),
        apps: APP_LIST.map((app) => app.name),
        openWindows: windows.map((w) => w.title),
        themes: [...THEME_IDS],
        appearances: [...APPEARANCES],
      });
      if (completion.choices.length > 0) {
        echoLine(command);
        console.log(completion.choices.join('  '));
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
      const shell = runShellLine(trimmedCommand);
      if (shell && 'lines' in shell) {
        for (const line of shell.lines) console[line.level](line.text);
        if (shell.destroy) destroySystem();
        return;
      }
      const [cmdName, ...args] = (shell ? shell.rest : trimmedCommand).split(/\s+/);
      const cmd = commands[cmdName.toLowerCase()];

      if (cmd) {
        answering = true;
        try {
          cmd.action(args);
        } catch (err) {
          console.error(`Error executing command: ${err instanceof Error ? err.message : String(err)}`);
        } finally {
          answering = false;
        }
      } else {
        console.error(`${shell ? 'sudo: ' : ''}${cmdName}: command not found`);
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
      <div className="console-screen min-h-full" onMouseUp={focusPrompt}>
        {logs.map((log) => (
          <LogItem key={log.id} log={log} getLogColor={getLogColor} formatMessage={formatMessage} />
        ))}
        {/* The prompt is the last line of the output and scrolls with it; a running command has none. */}
        {!isDeleting && (
          <label className="console-line console-command-row">
            <span className="console-command-prompt shrink-0">{PROMPT}</span>
            <input
              ref={inputRef}
              type="text"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              onKeyDown={handleCommand}
              aria-label="Command"
              autoCapitalize="off"
              autoComplete="off"
              enterKeyHint="go"
              autoCorrect="off"
              spellCheck={false}
              className="console-command-input bg-transparent flex-1 min-w-0 focus:outline-none"
            />
          </label>
        )}
        <div ref={consoleEndRef} />
      </div>
    </WindowLayout>
  );
};

export default ConsoleApp;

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
import { DESTRUCTION_LINES, runShellLine } from './rm';

interface LogEntry {
  id: string;
  timestamp: string;
  message: unknown[];
  type: 'log' | 'error' | 'warn' | 'info';
  expanded?: boolean;
}

interface Command {
  name: string;
  description: string;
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

const LogItem: React.FC<LogItemProps> = ({ log, getLogColor, formatMessage }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const displayMessage = formatMessage(log.message);
  const lines = displayMessage.split('\n');
  // Fold only when more than three lines would be hidden; folding away one
  // to three lines saves nothing.
  const isLong = lines.length > FOLD_SHOWN_LINES + 3;

  const content = isLong && !isExpanded
    ? lines.slice(0, FOLD_SHOWN_LINES).join('\n') + '\n...'
    : displayMessage;

  // Highlight the first line's prefix
  const firstNewline = content.indexOf('\n');
  const firstLine = firstNewline >= 0 ? content.slice(0, firstNewline) : content;
  const restLines = firstNewline >= 0 ? content.slice(firstNewline) : '';

  return (
    <div className={`mb-1 ${getLogColor(log.type)}`}>
      <div className="flex items-baseline">
        <span className="console-timestamp mr-2 select-none text-xs shrink-0">[{log.timestamp}]</span>
        <div className="flex-1 overflow-hidden min-w-0">
          <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">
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
      </div>
    </div>
  );
};

/** The remark after a panic is made once a page load, however often the console is opened. */
let panicRemarked = false;

export const ConsoleApp: React.FC = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [command, setCommand] = useState('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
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
      description: 'Show available commands',
      action: () => {
        console.info('Available commands:',
          Object.entries(commands)
            .map(([name, cmd]) => `\n${name}${cmd.name === 'apps' ? ' [list|open|close] [app]' : cmd.name === 'theme' ? ' [get|list|set|mode|toggle] [value]' : cmd.name === 'play' ? ' <url>' : ''}: ${cmd.description}`)
            .join('')
        );
      }
    },
    clear: {
      name: 'clear',
      description: 'Clear console output',
      action: () => setLogs([])
    },
    apps: {
      name: 'apps',
      description: 'Manage applications (list, open, close)',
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
      description: 'Play an audio or video URL in Media',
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
      description: 'Manage the desktop theme (get, list, set, mode, toggle)',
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
      description: 'Show system status',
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
      description: 'Show the running system version',
      action: () => console.info(`lok.computer v${SYSTEM_VERSION}`)
    },
    update: {
      name: 'update',
      description: 'Check for a system update',
      action: () => requestSystemUpdateCheck()
    },
    reboot: {
      name: 'reboot',
      description: 'Hard reload and boot the system again',
      action: () => void rebootSystem('console reboot command')
    }
  };

  useEffect(() => {
    const originalConsoleLog = console.log;
    const originalConsoleError = console.error;
    const originalConsoleWarn = console.warn;
    const originalConsoleInfo = console.info;

    const originals = { log: originalConsoleLog, error: originalConsoleError, warn: originalConsoleWarn, info: originalConsoleInfo };
    const captureLog = (type: LogEntry['type'], ...args: unknown[]) => {
      setLogs(prevLogs => [
        ...prevLogs,
        {
          id: createId(),
          timestamp: new Date().toLocaleTimeString(),
          message: args,
          type: type,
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

  const handleCommand = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const trimmedCommand = command.trim();
      if (!trimmedCommand) return;

      console.log(`> ${trimmedCommand}`);
      setCommandHistory(prev => [...prev, trimmedCommand]);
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
        try {
          cmd.action(args);
        } catch (err) {
          console.error(`Error executing command: ${err instanceof Error ? err.message : String(err)}`);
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

  return (
    <WindowLayout
      hasPadding={false}
      className="console-layout font-mono text-sm"
      footer={
        <div className="app-footer-row console-command-row justify-start">
          <span className="console-command-prompt mr-1">{'>'}</span>
          <input
            ref={inputRef}
            type="text"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            onKeyDown={handleCommand}
            placeholder='Type "help" for available commands'
            className="console-command-input bg-transparent flex-1 focus:outline-none"
            disabled={isDeleting}
          />
        </div>
      }
    >
      <div className="p-2 min-h-full">
        {logs.map((log) => (
          <LogItem key={log.id} log={log} getLogColor={getLogColor} formatMessage={formatMessage} />
        ))}
        <div ref={consoleEndRef} />
      </div>
    </WindowLayout>
  );
};

export default ConsoleApp;

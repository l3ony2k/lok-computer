/**
 * Tab completion for the console's prompt: the word being typed is completed from the choices its
 * position allows, as far as they agree. Pure, so it can be tested without the app.
 */

export interface CompletionSource {
  /** The listed commands. */
  commands: string[];
  /** Names `apps open` accepts; they may hold spaces. */
  apps: string[];
  /** Titles `apps close` accepts. */
  openWindows: string[];
  themes: string[];
  appearances: string[];
  /** The ways to finish a half-typed path (`cd`, `ls`, `cat`); a directory ends in a slash. */
  paths?: (partial: string) => string[];
}

export interface Completion {
  /** The line after completion; the same line when nothing could be added. */
  line: string;
  /** The choices to list when several remain and nothing more could be added. */
  choices: string[];
}

const SUBCOMMANDS: Record<string, string[]> = {
  apps: ['list', 'open', 'close'],
  theme: ['get', 'list', 'set', 'mode', 'toggle'],
};

const commonPrefix = (words: string[]): string => {
  let prefix = words[0] ?? '';
  for (const word of words) {
    let i = 0;
    while (i < prefix.length && i < word.length && prefix[i].toLowerCase() === word[i].toLowerCase()) i++;
    prefix = prefix.slice(0, i);
  }
  return prefix;
};

const PATH_COMMANDS = ['cd', 'ls', 'cat'];

/** The choices for the rest of the line after `head` (the words already complete, lower case). */
const choicesAfter = (head: string[], source: CompletionSource): string[] => {
  if (head.length === 0) return source.commands;
  const [command, sub] = head;
  if (head.length === 1) return SUBCOMMANDS[command] ?? [];
  if (command === 'apps' && sub === 'open') return source.apps;
  if (command === 'apps' && sub === 'close') return source.openWindows;
  if (head.length > 2) return [];
  if (command === 'theme' && sub === 'set') return source.themes;
  if (command === 'theme' && sub === 'mode') return source.appearances;
  return [];
};

export const completeLine = (line: string, source: CompletionSource): Completion => {
  const unchanged: Completion = { line, choices: [] };
  const text = line.replace(/^\s+/, '');
  if (!text) return unchanged;

  // `sudo` runs the rest as usual, so the rest completes as usual.
  const sudo = /^sudo\s+/i.exec(text);
  const body = sudo ? text.slice(sudo[0].length) : text;
  const lead = sudo ? 'sudo ' : '';

  const words = body.split(/\s+/);
  // An app name may hold spaces: everything after `apps open|close` is one word.
  const named = words.length > 2 && words[0].toLowerCase() === 'apps' && ['open', 'close'].includes(words[1].toLowerCase());
  const head = (named ? words.slice(0, 2) : words.slice(0, -1)).map((word) => word.toLowerCase());
  const partial = named ? body.replace(/^\S+\s+\S+\s+/, '') : words[words.length - 1];
  const kept = named ? `${words[0]} ${words[1]} ` : body.slice(0, body.length - partial.length);

  // A path completes from the file system; a directory takes no space, so the next part can follow.
  const isPath = head.length > 0 && PATH_COMMANDS.includes(head[0]) && !partial.startsWith('-');
  const matches = isPath
    ? source.paths?.(partial) ?? []
    : choicesAfter(head, source).filter((choice) => choice.toLowerCase().startsWith(partial.toLowerCase()));
  if (matches.length === 0) return unchanged;
  if (matches.length === 1) return { line: `${lead}${kept}${matches[0]}${matches[0].endsWith('/') ? '' : ' '}`, choices: [] };

  const prefix = commonPrefix(matches);
  if (prefix.length > partial.length) return { line: `${lead}${kept}${prefix}`, choices: [] };
  return { line, choices: matches };
};

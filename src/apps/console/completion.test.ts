import { describe, expect, test } from 'bun:test';
import { completeLine, type CompletionSource } from './completion';

const source: CompletionSource = {
  commands: ['help', 'clear', 'apps', 'play', 'theme', 'status', 'version', 'update', 'reboot'],
  apps: ['Are.na', 'Ask AI', 'About', 'Web', 'Weather'],
  openWindows: ['Console', 'Config'],
  themes: ['lok', '98', 'xp', 'tui', 'palm', 'glass'],
  appearances: ['light', 'dark', 'auto'],
};

describe('console completion', () => {
  test('completes a command name and adds a space', () => {
    expect(completeLine('ver', source)).toEqual({ line: 'version ', choices: [] });
  });

  test('lists the choices when several remain', () => {
    expect(completeLine('re', source)).toEqual({ line: 'reboot ', choices: [] });
    expect(completeLine('t', source)).toEqual({ line: 'theme ', choices: [] });
    expect(completeLine('a', source).line).toBe('apps ');
    expect(completeLine('theme ', source).choices).toEqual(['get', 'list', 'set', 'mode', 'toggle']);
  });

  test('completes as far as the choices agree', () => {
    expect(completeLine('apps open w', source)).toEqual({ line: 'apps open We', choices: [] });
    expect(completeLine('apps open We', source).choices).toEqual(['Web', 'Weather']);
  });

  test('completes subcommands, theme ids and appearances', () => {
    expect(completeLine('theme s', source).line).toBe('theme set ');
    expect(completeLine('theme set gl', source).line).toBe('theme set glass ');
    expect(completeLine('theme mode d', source).line).toBe('theme mode dark ');
  });

  test('completes app names with spaces, whatever the case', () => {
    expect(completeLine('apps open ask', source).line).toBe('apps open Ask AI ');
    expect(completeLine('apps open Ask A', source).line).toBe('apps open Ask AI ');
    expect(completeLine('apps close conf', source).line).toBe('apps close Config ');
  });

  test('completes after sudo', () => {
    expect(completeLine('sudo stat', source).line).toBe('sudo status ');
  });

  test('leaves the line alone when nothing fits', () => {
    expect(completeLine('', source)).toEqual({ line: '', choices: [] });
    expect(completeLine('xyz', source)).toEqual({ line: 'xyz', choices: [] });
    expect(completeLine('version x', source)).toEqual({ line: 'version x', choices: [] });
    expect(completeLine('theme set glass x', source)).toEqual({ line: 'theme set glass x', choices: [] });
  });

  test('completes paths for cd, ls and cat', () => {
    const paths = (partial: string) => ['Desktop/', 'Documents/', 'notes.txt'].filter((name) => name.startsWith(partial));
    expect(completeLine('cd Des', { ...source, paths })).toEqual({ line: 'cd Desktop/', choices: [] });
    expect(completeLine('cat no', { ...source, paths })).toEqual({ line: 'cat notes.txt ', choices: [] });
    expect(completeLine('ls D', { ...source, paths }).choices).toEqual(['Desktop/', 'Documents/']);
    expect(completeLine('ls -l', { ...source, paths })).toEqual({ line: 'ls -l', choices: [] });
  });
});

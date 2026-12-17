import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { runShellLine, type ShellResult } from './rm';
import { HOME, buildFs } from './fs';

const run = (line: string) => runShellLine(line) as ShellResult;
const text = (line: string) => run(line).lines.map((entry) => entry.text);

describe('console rm', () => {
  test('asks for an operand', () => {
    for (const line of ['rm', 'rm -rf', 'rm -r', 'sudo rm -rf']) {
      expect(text(line)[0]).toBe('rm: missing operand');
      expect(run(line).destroy).toBeUndefined();
    }
  });

  test('refuses the root without sudo for want of permission', () => {
    expect(text('rm -rf /')).toEqual(["rm: cannot remove '/': Permission denied"]);
    expect(text('rm -rf --no-preserve-root /')).toEqual(["rm: cannot remove '/': Permission denied"]);
    expect(text('rm -rf /*')[0]).toBe("rm: cannot remove '/bin': Permission denied");
  });

  test('sudo meets the failsafe, and names the way round it', () => {
    expect(text('sudo rm -rf /')).toEqual([
      "rm: it is dangerous to operate recursively on '/'",
      'rm: use --no-preserve-root to override this failsafe',
    ]);
    expect(run('sudo rm -rf /').destroy).toBeUndefined();
  });

  test('only root past the failsafe takes the system down', () => {
    for (const line of ['sudo rm -rf --no-preserve-root /', 'sudo rm -fr / --no-preserve-root', 'sudo rm -rf /*', 'sudo rm -r -f --no-preserve-root /']) {
      expect(run(line).destroy).toBe(true);
    }
    for (const line of ['rm -rf /', 'sudo rm -rf /', 'sudo rm /', 'sudo rm -f /', 'sudo rm -rf /tmp', 'rm -rf ~']) {
      expect(run(line).destroy).toBeUndefined();
    }
  });

  test('ordinary files are not there', () => {
    expect(text('rm notes.txt')).toEqual(["rm: cannot remove 'notes.txt': No such file or directory"]);
    expect(text('rm -f notes.txt')).toEqual([]);
    expect(text('rm /')).toEqual(["rm: cannot remove '/': Is a directory"]);
    expect(text('rm -x a')[0]).toBe("rm: invalid option -- 'x'");
  });

  test('sudo hands other commands on, and other lines are not its business', () => {
    expect(runShellLine('sudo theme list')).toEqual({ rest: 'theme list' });
    expect(runShellLine('help')).toBeNull();
    expect(text('sudo')[0]).toStartWith('usage: sudo');
  });

  test('the console does not advertise it', () => {
    const source = readFileSync(new URL('./ConsoleApp.tsx', import.meta.url), 'utf8');
    expect(source).not.toMatch(/rm -rf/);
  });
});

describe('rm in the console file system', () => {
  const root = buildFs({ apps: ['Notepad'], themes: ['lok'], version: '0.0.0' });
  const at = (line: string, cwd = HOME) => {
    const result = runShellLine(line, { root, cwd });
    if (!result || !('lines' in result)) throw new Error('not a shell line');
    return result;
  };
  const text = (line: string, cwd?: string) => at(line, cwd).lines.map((entry) => entry.text);

  test('a path that is not there is reported as missing, and -f keeps quiet about it', () => {
    expect(text('rm nothing.txt')).toEqual(["rm: cannot remove 'nothing.txt': No such file or directory"]);
    expect(text('rm -f nothing.txt')).toEqual([]);
  });

  test('a directory needs -r', () => {
    expect(text('rm Desktop')).toEqual(["rm: cannot remove 'Desktop': Is a directory"]);
  });

  test('what exists is never removed: the user is refused outside home, and the disk is read-only', () => {
    expect(text('rm /etc/hostname')).toEqual(["rm: cannot remove '/etc/hostname': Permission denied"]);
    expect(text('sudo rm /etc/hostname')).toEqual(["rm: cannot remove '/etc/hostname': Read-only file system"]);
    expect(text('rm -rf Desktop')).toEqual(["rm: cannot remove 'Desktop': Read-only file system"]);
    expect(text('rm -f /etc/hostname')).toEqual(["rm: cannot remove '/etc/hostname': Permission denied"]);
  });

  test('a path that climbs to the root meets the same failsafe as /', () => {
    expect(text('rm -rf ../..')).toEqual(["rm: cannot remove '../..': Permission denied"]);
    expect(text('sudo rm -rf ..', '/etc')[0]).toBe("rm: it is dangerous to operate recursively on '..'");
    expect(at('sudo rm -rf --no-preserve-root ..', '/etc').destroy).toBe(true);
  });
});

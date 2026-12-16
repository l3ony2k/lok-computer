import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { runShellLine, type ShellResult } from './rm';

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

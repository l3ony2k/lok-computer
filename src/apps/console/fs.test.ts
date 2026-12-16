import { describe, expect, test } from 'bun:test';
import { BINARY, DENIED, HOME, buildFs, completePath, displayPath, isDir, listDir, lookup, resolvePath } from './fs';

const root = buildFs({ apps: ['Notepad', 'Ask AI'], themes: ['lok', 'xp'], version: '1.2.3' });
const at = (path: string) => lookup(root, path);

describe('console file system', () => {
  test('resolves relative paths, home and dots', () => {
    expect(resolvePath(HOME, 'Desktop')).toBe('/home/user/Desktop');
    expect(resolvePath(HOME, '..')).toBe('/home');
    expect(resolvePath('/etc', '~')).toBe(HOME);
    expect(resolvePath('/etc', '~/Documents/')).toBe('/home/user/Documents');
    expect(resolvePath('/usr/share', '../../../..')).toBe('/');
    expect(resolvePath('/', './etc//hosts')).toBe('/etc/hosts');
  });

  test('shows home as a tilde', () => {
    expect(displayPath(HOME)).toBe('~');
    expect(displayPath('/home/user/Desktop')).toBe('~/Desktop');
    expect(displayPath('/home/username')).toBe('/home/username');
    expect(displayPath('/')).toBe('/');
  });

  test('finds files, binaries and directories', () => {
    expect(at('/etc/hostname')).toEqual({ node: 'lok.computer' });
    expect(at('/bin/ls')).toEqual({ node: BINARY });
    const desktop = at('/home/user/Desktop');
    expect('node' in desktop && isDir(desktop.node) && Object.keys(desktop.node)).toEqual(['Notepad', 'Ask AI']);
    expect(at('/')).toEqual({ node: root });
  });

  test('says why a path cannot be reached', () => {
    expect(at('/nope')).toEqual({ error: 'missing' });
    expect(at('/etc/hosts/x')).toEqual({ error: 'notdir' });
    expect(at('/root')).toEqual({ node: DENIED });
    expect(at('/root/secrets')).toEqual({ error: 'denied' });
    expect(at('/etc/constructor')).toEqual({ error: 'missing' });
  });

  test('lists a directory sorted, hiding dot files unless asked', () => {
    expect(listDir(root)).toEqual(['bin/', 'boot/', 'dev/', 'etc/', 'home/', 'lib/', 'proc/', 'root/', 'srv/', 'sys/', 'tmp/', 'usr/', 'var/']);
    const lok = at('/home/lok');
    if (!('node' in lok) || !isDir(lok.node)) throw new Error('no /home/lok');
    expect(listDir(lok.node)).toEqual(['Desktop/', 'Documents/', 'Music/', 'Pictures/']);
    expect(listDir(lok.node, true).slice(0, 3)).toEqual(['.cache/', '.config/', '.local/']);
  });

  test('completes paths', () => {
    expect(completePath(root, HOME, 'De')).toEqual(['Desktop/']);
    expect(completePath(root, HOME, '/e')).toEqual(['/etc/']);
    expect(completePath(root, HOME, '/etc/ho')).toEqual(['/etc/hostname', '/etc/hosts']);
    expect(completePath(root, '/etc', '../u')).toEqual(['../usr/']);
    expect(completePath(root, HOME, '~/Doc')).toEqual(['~/Documents/']);
    expect(completePath(root, HOME, '/root/')).toEqual([]);
    expect(completePath(root, '/home/lok', '.c')).toEqual(['.cache/', '.config/']);
  });
});

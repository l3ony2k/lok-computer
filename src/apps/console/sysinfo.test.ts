import { describe, expect, test } from 'bun:test';
import { LOGO, browserName, systemRows, uptime } from './sysinfo';

describe('console system facts', () => {
  test('names the browser from its user agent', () => {
    expect(browserName('Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36')).toBe('Chrome 131');
    expect(browserName('Mozilla/5.0 (Windows) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0')).toBe('Edge 131');
    expect(browserName('Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0')).toBe('Firefox 133');
    expect(browserName('Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1')).toBe('Safari 18');
    expect(browserName('curl/8')).toBe('a web browser');
  });

  test('writes uptime in its largest units', () => {
    expect(uptime(4_000)).toBe('4 secs');
    expect(uptime(1_000)).toBe('1 sec');
    expect(uptime(61_000)).toBe('1 min');
    expect(uptime(2 * 3600_000 + 5 * 60_000 + 9_000)).toBe('2 hours, 5 mins');
    expect(uptime(26 * 3600_000)).toBe('1 day, 2 hours');
  });

  test('lists the facts and leaves a 1x scale out', () => {
    const rows = systemRows({ version: '1.2.3', userAgent: 'Firefox/133.0', kernel: 'React 19', uptimeMs: 0, apps: 18, windows: 1, width: 1440, height: 900, scale: 1, theme: 'XP', scheme: 'light', font: 'Lucida Console', locale: 'en-GB' });
    expect(rows[0]).toEqual(['OS', 'lok.computer 1.2.3']);
    expect(Object.fromEntries(rows).Display).toBe('1440x900');
    expect(Object.fromEntries(rows).WM).toBe('1 window open');
  });

  test('keeps the logo plain ASCII', () => {
    expect(LOGO.every((line) => /^[\x20-\x7e]+$/.test(line))).toBe(true);
  });
});

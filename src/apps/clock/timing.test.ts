import { describe, expect, test } from 'bun:test';
import {
  DEFAULT_COUNTDOWN_MS,
  MAX_COUNTDOWN_MS,
  MAX_LAPS,
  countdownDone,
  countdownLeft,
  countdownRunning,
  defaultTimingState,
  durationOf,
  formatCountdown,
  formatStopwatch,
  lapRows,
  lapStopwatch,
  newCountdown,
  newStopwatch,
  normalizeTimingState,
  partsOf,
  pauseCountdown,
  resetCountdown,
  startCountdown,
  startStopwatch,
  stopStopwatch,
  stopwatchElapsed,
} from './timing';

describe('stopwatch', () => {
  test('gathers time across runs and stands still while stopped', () => {
    let watch = startStopwatch(newStopwatch(), 1000);
    expect(stopwatchElapsed(watch, 3500)).toBe(2500);
    watch = stopStopwatch(watch, 3500);
    expect(stopwatchElapsed(watch, 90000)).toBe(2500);
    watch = startStopwatch(watch, 100000);
    expect(stopwatchElapsed(watch, 101000)).toBe(3500);
  });

  test('starting twice or stopping twice changes nothing', () => {
    const running = startStopwatch(newStopwatch(), 1000);
    expect(startStopwatch(running, 5000)).toBe(running);
    const stopped = stopStopwatch(running, 2000);
    expect(stopStopwatch(stopped, 9000)).toBe(stopped);
  });

  test('laps record totals only while running, up to the limit', () => {
    let watch = startStopwatch(newStopwatch(), 0);
    watch = lapStopwatch(watch, 1200);
    watch = lapStopwatch(watch, 3000);
    expect(watch.laps).toEqual([1200, 3000]);
    expect(lapRows(watch.laps)).toEqual([
      { number: 2, split: 1800, total: 3000 },
      { number: 1, split: 1200, total: 1200 },
    ]);
    const stopped = stopStopwatch(watch, 4000);
    expect(lapStopwatch(stopped, 5000)).toBe(stopped);
    const full = { ...watch, laps: Array.from({ length: MAX_LAPS }, (_, index) => index) };
    expect(lapStopwatch(full, 9000)).toBe(full);
  });

  test('a clock that jumps back never shows negative time', () => {
    expect(stopwatchElapsed(startStopwatch(newStopwatch(), 5000), 1000)).toBe(0);
  });
});

describe('countdown', () => {
  test('runs down, pauses with what is left, and resumes from there', () => {
    let timer = startCountdown(newCountdown(60000), 1000);
    expect(countdownRunning(timer, 2000)).toBe(true);
    expect(countdownLeft(timer, 21000)).toBe(40000);
    timer = pauseCountdown(timer, 21000);
    expect(countdownRunning(timer, 22000)).toBe(false);
    expect(countdownLeft(timer, 99000)).toBe(40000);
    timer = startCountdown(timer, 100000);
    expect(countdownLeft(timer, 110000)).toBe(30000);
  });

  test('is done once its end has passed, and reset returns the set length', () => {
    const timer = startCountdown(newCountdown(5000), 0);
    expect(countdownDone(timer, 4999)).toBe(false);
    expect(countdownDone(timer, 5000)).toBe(true);
    expect(countdownLeft(timer, 9000)).toBe(0);
    expect(pauseCountdown(timer, 9000)).toBe(timer);
    expect(resetCountdown(timer)).toEqual(newCountdown(5000));
  });

  test('does not start from nothing', () => {
    const empty = newCountdown(0);
    expect(startCountdown(empty, 1000)).toBe(empty);
  });

  test('clamps its length', () => {
    expect(newCountdown(-5).duration).toBe(0);
    expect(newCountdown(Number.NaN).duration).toBe(0);
    expect(durationOf(200, 0, 0)).toBe(MAX_COUNTDOWN_MS);
    expect(durationOf(0, 1, 30)).toBe(90000);
  });
});

describe('formatting', () => {
  test('stopwatch shows hundredths and hours only when needed', () => {
    expect(formatStopwatch(0)).toBe('00:00.00');
    expect(formatStopwatch(61234)).toBe('01:01.23');
    expect(formatStopwatch(3723456)).toBe('1:02:03.45');
  });

  test('countdown shows the second it is in', () => {
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatCountdown(1)).toBe('00:01');
    expect(formatCountdown(59001)).toBe('01:00');
    expect(formatCountdown(3600000)).toBe('1:00:00');
  });

  test('parts split a span', () => {
    expect(partsOf(3723999)).toEqual({ hours: 1, minutes: 2, seconds: 3 });
  });
});

describe('normalizeTimingState', () => {
  test('falls back to the defaults', () => {
    expect(normalizeTimingState(undefined)).toEqual(defaultTimingState());
    expect(normalizeTimingState('x')).toEqual(defaultTimingState());
    expect(defaultTimingState().countdown.duration).toBe(DEFAULT_COUNTDOWN_MS);
  });

  test('keeps a running stopwatch and countdown', () => {
    const stored = {
      stopwatch: { startedAt: 5000, banked: 1200, laps: [400, 'x', -1, 900] },
      countdown: { duration: 60000, endsAt: 90000, left: 0, rang: null },
    };
    expect(normalizeTimingState(stored)).toEqual({
      stopwatch: { startedAt: 5000, banked: 1200, laps: [400, 900] },
      countdown: { duration: 60000, endsAt: 90000, left: 0, rang: null },
    });
  });

  test('drops nonsense', () => {
    expect(normalizeTimingState({
      stopwatch: { startedAt: 'now', banked: -3, laps: 7 },
      countdown: { duration: 1e12, endsAt: Number.NaN, left: 1e12 },
    })).toEqual({
      stopwatch: { startedAt: null, banked: 0, laps: [] },
      countdown: { duration: MAX_COUNTDOWN_MS, endsAt: null, left: MAX_COUNTDOWN_MS, rang: null },
    });
  });
});

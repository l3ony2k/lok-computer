/**
 * The stopwatch and the countdown, as plain state. Both hold wall-clock stamps rather than a
 * running count, so they keep time through a reload, a closed window or a sleeping tab.
 */

export interface StopwatchState {
  /** When the current run began, or null while stopped. */
  startedAt: number | null;
  /** Time gathered before the current run. */
  banked: number;
  /** Total elapsed at each lap, oldest first. */
  laps: number[];
}

export interface CountdownState {
  /** The length last set, which Reset returns to. */
  duration: number;
  /** When it reaches zero, or null while paused or unset. */
  endsAt: number | null;
  /** What was left when it was paused (the whole duration before the first start). */
  left: number;
  /** The end that has already been announced, so a reload does not ring twice. */
  rang: number | null;
}

export const TIMING_STATE_KEY = 'app:clock-timing';
export const MAX_LAPS = 99;
export const MAX_COUNTDOWN_MS = (99 * 3600 + 59 * 60 + 59) * 1000;
export const DEFAULT_COUNTDOWN_MS = 5 * 60 * 1000;

export const newStopwatch = (): StopwatchState => ({ startedAt: null, banked: 0, laps: [] });

export const stopwatchElapsed = (watch: StopwatchState, now: number): number =>
  watch.banked + (watch.startedAt === null ? 0 : Math.max(0, now - watch.startedAt));

export const startStopwatch = (watch: StopwatchState, now: number): StopwatchState =>
  watch.startedAt === null ? { ...watch, startedAt: now } : watch;

export const stopStopwatch = (watch: StopwatchState, now: number): StopwatchState =>
  watch.startedAt === null ? watch : { ...watch, startedAt: null, banked: stopwatchElapsed(watch, now) };

export const lapStopwatch = (watch: StopwatchState, now: number): StopwatchState =>
  watch.startedAt === null || watch.laps.length >= MAX_LAPS
    ? watch
    : { ...watch, laps: [...watch.laps, stopwatchElapsed(watch, now)] };

/** Each lap's own length beside the total it ended on, newest first. */
export const lapRows = (laps: readonly number[]): Array<{ number: number; split: number; total: number }> =>
  laps.map((total, index) => ({ number: index + 1, split: total - (laps[index - 1] ?? 0), total })).reverse();

const clampDuration = (ms: number): number =>
  Math.min(MAX_COUNTDOWN_MS, Math.max(0, Math.round(Number.isFinite(ms) ? ms : 0)));

export const newCountdown = (duration = DEFAULT_COUNTDOWN_MS): CountdownState => {
  const length = clampDuration(duration);
  return { duration: length, endsAt: null, left: length, rang: null };
};

export const countdownLeft = (timer: CountdownState, now: number): number =>
  timer.endsAt === null ? timer.left : Math.max(0, timer.endsAt - now);

export const countdownRunning = (timer: CountdownState, now: number): boolean =>
  timer.endsAt !== null && timer.endsAt > now;

/** Ran out, and nobody has reset it since. */
export const countdownDone = (timer: CountdownState, now: number): boolean =>
  timer.endsAt !== null && timer.endsAt <= now;

export const startCountdown = (timer: CountdownState, now: number): CountdownState =>
  timer.endsAt !== null || timer.left <= 0 ? timer : { ...timer, endsAt: now + timer.left };

export const pauseCountdown = (timer: CountdownState, now: number): CountdownState =>
  countdownRunning(timer, now) ? { ...timer, endsAt: null, left: countdownLeft(timer, now) } : timer;

export const resetCountdown = (timer: CountdownState): CountdownState => newCountdown(timer.duration);

export const partsOf = (ms: number): { hours: number; minutes: number; seconds: number } => {
  const total = Math.floor(Math.max(0, ms) / 1000);
  return { hours: Math.floor(total / 3600), minutes: Math.floor((total % 3600) / 60), seconds: total % 60 };
};

export const durationOf = (hours: number, minutes: number, seconds: number): number =>
  clampDuration((hours * 3600 + minutes * 60 + seconds) * 1000);

const two = (value: number): string => String(value).padStart(2, '0');

/** 00:00.00, growing an hours field only when it is needed. */
export const formatStopwatch = (ms: number): string => {
  const { hours, minutes, seconds } = partsOf(ms);
  const hundredths = Math.floor((Math.max(0, ms) % 1000) / 10);
  return `${hours > 0 ? `${hours}:` : ''}${two(minutes)}:${two(seconds)}.${two(hundredths)}`;
};

/** A countdown shows the second it is in, so it reads 0:01 until the very end and never 0:00 early. */
export const formatCountdown = (ms: number): string => {
  const { hours, minutes, seconds } = partsOf(Math.ceil(Math.max(0, ms) / 1000) * 1000);
  return `${hours > 0 ? `${hours}:` : ''}${two(minutes)}:${two(seconds)}`;
};

export interface TimingState {
  stopwatch: StopwatchState;
  countdown: CountdownState;
}

export const defaultTimingState = (): TimingState => ({ stopwatch: newStopwatch(), countdown: newCountdown() });

const stamp = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;

const span = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;

export const normalizeTimingState = (stored: unknown): TimingState => {
  const raw = (stored && typeof stored === 'object' ? stored : {}) as { stopwatch?: unknown; countdown?: unknown };
  const watch = (raw.stopwatch && typeof raw.stopwatch === 'object' ? raw.stopwatch : {}) as Record<string, unknown>;
  const timer = (raw.countdown && typeof raw.countdown === 'object' ? raw.countdown : {}) as Record<string, unknown>;

  const laps = Array.isArray(watch.laps)
    ? watch.laps.filter((lap): lap is number => typeof lap === 'number' && Number.isFinite(lap) && lap >= 0).slice(0, MAX_LAPS)
    : [];
  const duration = 'duration' in timer ? clampDuration(span(timer.duration)) : DEFAULT_COUNTDOWN_MS;
  const endsAt = stamp(timer.endsAt);

  return {
    stopwatch: { startedAt: stamp(watch.startedAt), banked: span(watch.banked), laps },
    countdown: {
      duration,
      endsAt,
      left: endsAt === null ? Math.min(duration, 'left' in timer ? span(timer.left) : duration) : 0,
      rang: stamp(timer.rang),
    },
  };
};

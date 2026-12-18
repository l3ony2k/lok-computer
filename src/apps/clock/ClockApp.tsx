import React, { useEffect, useMemo, useRef, useState } from 'react';
import { WindowLayout } from '@/components/window/WindowLayout';
import { RetroButton } from '@/components/ui/RetroButton';
import { TabStrip } from '@/components/ui/TabStrip';
import { toast } from '@/lib/toast';
import { Select, type SelectItem } from '@/components/ui/Select';
import { usePersistedState } from '@/hooks/useStorage';
import { swatchBeats } from '@/lib/internetTime';
import { scrollIntoViewWithin } from '@/lib/utils';
import {
  CLOCK_STATE_KEY,
  MAX_ZONES,
  dayRelation,
  defaultClockState,
  formatDelta,
  formatUtcOffset,
  formatZoneDate,
  formatZoneTime,
  labelForZone,
  localZoneId,
  normalizeClockState,
  supportedZones,
  zoneLabel,
  zoneOffsetMinutes,
  type ClockState,
  type ClockZone,
} from './time';
import {
  MAX_LAPS,
  TIMING_STATE_KEY,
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
  type CountdownState,
  type StopwatchState,
  type TimingState,
} from './timing';
import './clock.css';

const CLOCK_TABS = [
  { id: 'world', label: 'World' },
  { id: 'stopwatch', label: 'Stopwatch' },
  { id: 'timer', label: 'Timer' },
] as const;

type ClockTab = (typeof CLOCK_TABS)[number]['id'];

const isClockTab = (value: unknown): value is ClockTab => CLOCK_TABS.some((tab) => tab.id === value);

export interface ClockAppProps {
  /** Tab to open; the share link carries it as `?tab=`. */
  initialTab?: string;
  onPropsChange?: (props: Record<string, unknown>) => void;
}

interface PanelProps {
  toolbar: React.ReactNode;
}

// Centibeats turn every 864 ms and seconds every 1000 ms; half a second keeps both honest.
const TICK_MS = 500;

const DEFAULT_STATE = defaultClockState();
const DEFAULT_TIMING = defaultTimingState();

interface ZoneGroup {
  area: string;
  zones: Array<{ id: string; name: string }>;
}

/** Groups "Area/City" ids by area so a 400-entry select stays scannable. */
const groupZones = (ids: string[]): ZoneGroup[] => {
  const groups = new Map<string, ZoneGroup['zones']>();
  for (const id of ids) {
    const slash = id.indexOf('/');
    const area = slash === -1 ? 'Other' : id.slice(0, slash);
    // "Argentina/San Juan" and "San Juan" both live under America.
    const name = (slash === -1 ? id : id.slice(slash + 1)).replace(/_/g, ' ');
    const list = groups.get(area);
    if (list) list.push({ id, name });
    else groups.set(area, [{ id, name }]);
  }
  return [...groups.entries()].map(([area, zones]) => ({ area, zones }));
};

const useNow = (intervalMs: number): Date => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
};

interface ZoneRowProps {
  zone: ClockZone;
  now: Date;
  localZone: string;
  localOffset: number;
  onRemove: (id: string) => void;
}

const ZoneRow: React.FC<ZoneRowProps> = ({ zone, now, localZone, localOffset, onRemove }) => {
  const delta = formatDelta(zoneOffsetMinutes(zone.id, now) - localOffset);
  const day = dayRelation(zone.id, localZone, now);
  return (
    <li className="clock-row" data-zone-id={zone.id}>
      <span className="clock-row-label" title={zone.id}>{zone.label}</span>
      <span className="clock-row-meta text-xs">
        {day !== 'same' && <span className="clock-row-day">{day}</span>}
        <span className="clock-row-delta">{delta}</span>
      </span>
      <time className="clock-row-time" dateTime={now.toISOString()}>{formatZoneTime(zone.id, now)}</time>
      <button
        type="button"
        className="clock-row-remove"
        aria-label={`Remove ${zone.label}`}
        title={`Remove ${zone.label}`}
        onClick={() => onRemove(zone.id)}
      >
        ×
      </button>
    </li>
  );
};

type PendingFocus = { scrollTo: string } | { focus: string | 'select' };

const WorldClock: React.FC<PanelProps> = ({ toolbar }) => {
  const now = useNow(TICK_MS);
  const localZone = useMemo(localZoneId, []);
  const [state, setState] = usePersistedState<ClockState>({
    key: CLOCK_STATE_KEY,
    defaultValue: DEFAULT_STATE,
    normalize: normalizeClockState,
    debounceMs: 200,
  });
  const [pick, setPick] = useState('');
  const listRef = useRef<HTMLUListElement>(null);
  const selectRef = useRef<HTMLSelectElement>(null);
  const pending = useRef<PendingFocus | null>(null);

  const zoneGroups = useMemo(() => groupZones(supportedZones()), []);
  const zoneIds = useMemo(() => new Set(state.zones.map((zone) => zone.id)), [state.zones]);
  const localOffset = zoneOffsetMinutes(localZone, now);
  const isFull = state.zones.length >= MAX_ZONES;
  const canAdd = pick !== '' && !zoneIds.has(pick) && !isFull;

  const addZone = () => {
    if (!canAdd) return;
    const id = pick;
    pending.current = { scrollTo: id };
    setState((prev) => (
      prev.zones.some((zone) => zone.id === id) || prev.zones.length >= MAX_ZONES
        ? prev
        : { ...prev, zones: [...prev.zones, { id, label: labelForZone(id) }] }
    ));
    setPick('');
  };

  const removeZone = (id: string) => {
    const index = state.zones.findIndex((zone) => zone.id === id);
    const neighbour = state.zones[index + 1] ?? state.zones[index - 1];
    pending.current = { focus: neighbour?.id ?? 'select' };
    setState((prev) => ({ ...prev, zones: prev.zones.filter((zone) => zone.id !== id) }));
  };

  const resetZones = () => {
    pending.current = null;
    setState(defaultClockState());
  };

  // A new row scrolls into view inside the list only, and removing a row with
  // the keyboard hands focus to its neighbour instead of dropping it on the body.
  useEffect(() => {
    const action = pending.current;
    if (!action) return;
    pending.current = null;
    const list = listRef.current;
    if ('scrollTo' in action) {
      scrollIntoViewWithin(list?.querySelector<HTMLElement>(`[data-zone-id="${CSS.escape(action.scrollTo)}"]`));
      return;
    }
    if (action.focus === 'select') {
      selectRef.current?.focus({ preventScroll: true });
      return;
    }
    list?.querySelector<HTMLButtonElement>(`[data-zone-id="${CSS.escape(action.focus)}"] .clock-row-remove`)
      ?.focus({ preventScroll: true });
  }, [state.zones]);

  const zoneItems = useMemo<SelectItem[]>(() => [
    { value: '', label: isFull ? `Limit of ${MAX_ZONES} zones` : 'Choose a zone…' },
    ...zoneGroups.map((group) => ({
      group: group.area,
      options: group.zones.map((zone) => ({ value: zone.id, label: zone.name, disabled: zoneIds.has(zone.id) })),
    })),
  ], [isFull, zoneGroups, zoneIds]);

  return (
    <WindowLayout
      className="clock-window"
      hasPadding={false}
      toolbar={toolbar}
      footer={
        <div className="app-footer-row clock-footer">
          <div className="clock-add">
            <Select
              ref={selectRef}
              className="search-input clock-select"
              compact
              aria-label="Time zone to add"
              value={pick}
              disabled={isFull}
              onValueChange={setPick}
              items={zoneItems}
            />
            <RetroButton size="sm" onClick={addZone} disabled={!canAdd}>Add</RetroButton>
          </div>
          <RetroButton size="sm" onClick={resetZones} title="Restore the default zones">Reset</RetroButton>
        </div>
      }
    >
      <div className="clock-body">
        <section className="clock-internet" aria-label="Internet time">
          <span className="clock-beats text-2xl">@{swatchBeats(now)}</span>
          <span className="clock-caption text-xs">Internet time · BMT</span>
        </section>

        <section className="clock-local" aria-label="Local time">
          <span className="clock-local-label" title={localZone}>{zoneLabel(localZone)}</span>
          <span className="clock-local-offset text-xs">{formatUtcOffset(localOffset)}</span>
          <time className="clock-local-time text-2xl" dateTime={now.toISOString()}>
            {formatZoneTime(localZone, now, true)}
          </time>
          <span className="clock-local-date text-xs">{formatZoneDate(localZone, now)}</span>
        </section>

        {state.zones.length > 0 ? (
          <ul ref={listRef} className="clock-list" aria-label="World clock">
            {state.zones.map((zone) => (
              <ZoneRow
                key={zone.id}
                zone={zone}
                now={now}
                localZone={localZone}
                localOffset={localOffset}
                onRemove={removeZone}
              />
            ))}
          </ul>
        ) : (
          <p className="clock-empty text-xs">No zones. Choose one below, or Reset for the defaults.</p>
        )}
      </div>
    </WindowLayout>
  );
};

/** The time now, re-read every frame while `running` and left alone otherwise. */
const useFrameNow = (running: boolean): number => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    let frame = requestAnimationFrame(function step() {
      setNow(Date.now());
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [running]);
  return running ? now : Date.now();
};

interface StopwatchProps extends PanelProps {
  watch: StopwatchState;
  onChange: (update: (watch: StopwatchState) => StopwatchState) => void;
}

const Stopwatch: React.FC<StopwatchProps> = ({ toolbar, watch, onChange }) => {
  const running = watch.startedAt !== null;
  const now = useFrameNow(running);
  const elapsed = stopwatchElapsed(watch, now);
  const rows = lapRows(watch.laps);
  const untouched = !running && elapsed === 0;

  return (
    <WindowLayout
      className="clock-window"
      hasPadding={false}
      toolbar={toolbar}
      footer={
        <div className="app-footer-row clock-footer clock-controls">
          <RetroButton
            size="sm"
            variant="primary"
            onClick={() => onChange((prev) => (prev.startedAt === null ? startStopwatch(prev, Date.now()) : stopStopwatch(prev, Date.now())))}
          >
            {running ? 'Stop' : untouched ? 'Start' : 'Resume'}
          </RetroButton>
          <RetroButton
            size="sm"
            disabled={!running || watch.laps.length >= MAX_LAPS}
            onClick={() => onChange((prev) => lapStopwatch(prev, Date.now()))}
          >
            Lap
          </RetroButton>
          <RetroButton size="sm" disabled={untouched} onClick={() => onChange(newStopwatch)}>Reset</RetroButton>
        </div>
      }
    >
      <div className="clock-body">
        <section className="clock-readout" aria-label="Stopwatch" data-running={running || undefined}>
          <span className="clock-big text-2xl" role="timer" aria-live="off">{formatStopwatch(elapsed)}</span>
          {watch.laps.length > 0 && (
            <span className="clock-caption text-xs">
              Lap {watch.laps.length + 1} · {formatStopwatch(elapsed - watch.laps[watch.laps.length - 1])}
            </span>
          )}
        </section>
        {rows.length > 0 ? (
          <ol className="clock-list" aria-label="Laps">
            {rows.map((row) => (
              <li key={row.number} className="clock-row clock-lap">
                <span className="clock-row-label">Lap {row.number}</span>
                <span className="clock-row-meta text-xs">{formatStopwatch(row.total)}</span>
                <span className="clock-row-time">{formatStopwatch(row.split)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="clock-empty text-xs">Lap marks a split while the stopwatch runs.</p>
        )}
      </div>
    </WindowLayout>
  );
};

const PRESETS = [1, 5, 10, 25, 60] as const;

interface CountdownProps extends PanelProps {
  timer: CountdownState;
  onChange: (update: (timer: CountdownState) => CountdownState) => void;
}

const Countdown: React.FC<CountdownProps> = ({ toolbar, timer, onChange }) => {
  const now = useNow(200).getTime();
  const running = countdownRunning(timer, now);
  const done = countdownDone(timer, now);
  const left = countdownLeft(timer, now);
  // Before the first start the length can still be set; after it the fields would only mislead.
  const setting = timer.endsAt === null && timer.left === timer.duration;
  const parts = partsOf(timer.duration);

  const setPart = (part: 'hours' | 'minutes' | 'seconds', text: string) => {
    const value = Math.max(0, Math.floor(Number(text) || 0));
    const next = { ...parts, [part]: Math.min(part === 'hours' ? 99 : 59, value) };
    onChange(() => newCountdown(durationOf(next.hours, next.minutes, next.seconds)));
  };

  const field = (part: 'hours' | 'minutes' | 'seconds', label: string) => (
    <label className="clock-field">
      <input
        className="search-input clock-field-input"
        type="number"
        inputMode="numeric"
        min={0}
        max={part === 'hours' ? 99 : 59}
        value={parts[part]}
        onChange={(event) => setPart(part, event.target.value)}
        onFocus={(event) => event.target.select()}
      />
      <span className="clock-field-label text-xs">{label}</span>
    </label>
  );

  return (
    <WindowLayout
      className="clock-window"
      hasPadding={false}
      toolbar={toolbar}
      footer={
        <div className="app-footer-row clock-footer clock-controls">
          <RetroButton
            size="sm"
            variant="primary"
            disabled={done || (!running && left <= 0)}
            onClick={() => onChange((prev) => (countdownRunning(prev, Date.now()) ? pauseCountdown(prev, Date.now()) : startCountdown(prev, Date.now())))}
          >
            {running ? 'Pause' : setting ? 'Start' : 'Resume'}
          </RetroButton>
          <RetroButton size="sm" disabled={setting} onClick={() => onChange(resetCountdown)}>Reset</RetroButton>
        </div>
      }
    >
      <div className="clock-body">
        {/* Themes may draw the share that has run (a bar, a ring) from --clock-progress, 0 to 1. */}
        <section
          className="clock-readout"
          aria-label="Timer"
          data-done={done || undefined}
          data-running={running || undefined}
          style={{ '--clock-progress': timer.duration > 0 ? (1 - left / timer.duration).toFixed(4) : '0' } as React.CSSProperties}
        >
          <span className="clock-big text-2xl" role="timer" aria-live="off">{formatCountdown(left)}</span>
          <span className="clock-caption text-xs">
            {done ? 'Time is up' : setting ? 'Set a time, then Start' : `of ${formatCountdown(timer.duration)}`}
          </span>
        </section>
        {setting && (
          <section className="clock-set" aria-label="Length">
            <div className="clock-fields">
              {field('hours', 'hours')}
              {field('minutes', 'min')}
              {field('seconds', 'sec')}
            </div>
            <div className="clock-presets">
              {PRESETS.map((minutes) => (
                <RetroButton
                  key={minutes}
                  size="sm"
                  aria-pressed={timer.duration === minutes * 60000}
                  onClick={() => onChange(() => newCountdown(minutes * 60000))}
                >
                  {minutes < 60 ? `${minutes} min` : '1 hour'}
                </RetroButton>
              ))}
            </div>
          </section>
        )}
      </div>
    </WindowLayout>
  );
};

/** Three short tones; silent where audio is not allowed yet. */
const chime = () => {
  try {
    const context = new AudioContext();
    [0, 0.22, 0.44].forEach((at) => {
      const tone = context.createOscillator();
      const level = context.createGain();
      tone.frequency.value = 880;
      level.gain.setValueAtTime(0.0001, context.currentTime + at);
      level.gain.exponentialRampToValueAtTime(0.2, context.currentTime + at + 0.02);
      level.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + at + 0.16);
      tone.connect(level).connect(context.destination);
      tone.start(context.currentTime + at);
      tone.stop(context.currentTime + at + 0.18);
    });
    window.setTimeout(() => void context.close(), 1200);
  } catch {
    // The notice still says it.
  }
};

/** An end this long past was missed while the window was closed: say so, but do not ring. */
const LATE_MS = 5000;

export const ClockApp: React.FC<ClockAppProps> = ({ initialTab, onPropsChange }) => {
  const [tab, setTab] = useState<ClockTab>(isClockTab(initialTab) ? initialTab : 'world');
  const [timing, setTiming] = usePersistedState<TimingState>({
    key: TIMING_STATE_KEY,
    defaultValue: DEFAULT_TIMING,
    normalize: normalizeTimingState,
    debounceMs: 200,
  });

  // A link opened while the clock is already up moves it to that tab.
  useEffect(() => {
    if (isClockTab(initialTab)) setTab(initialTab);
  }, [initialTab]);

  const selectTab = (next: ClockTab) => {
    setTab(next);
    onPropsChange?.({ initialTab: next });
  };

  // The countdown rings whichever tab is showing, once per end.
  const { endsAt, rang } = timing.countdown;
  useEffect(() => {
    if (endsAt === null || rang === endsAt) return;
    const ring = () => {
      if (Date.now() - endsAt < LATE_MS) chime();
      toast('Timer finished', { description: `${formatCountdown(timing.countdown.duration)} is up.` });
      setTiming((prev) => (prev.countdown.endsAt === endsAt ? { ...prev, countdown: { ...prev.countdown, rang: endsAt } } : prev));
    };
    const timer = window.setTimeout(ring, Math.max(0, endsAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [endsAt, rang, timing.countdown.duration, setTiming]);

  const toolbar = <TabStrip tabs={CLOCK_TABS} selected={tab} onSelect={selectTab} label="Clock" />;

  if (tab === 'stopwatch') {
    return (
      <Stopwatch
        toolbar={toolbar}
        watch={timing.stopwatch}
        onChange={(update) => setTiming((prev) => ({ ...prev, stopwatch: update(prev.stopwatch) }))}
      />
    );
  }
  if (tab === 'timer') {
    return (
      <Countdown
        toolbar={toolbar}
        timer={timing.countdown}
        onChange={(update) => setTiming((prev) => ({ ...prev, countdown: update(prev.countdown) }))}
      />
    );
  }
  return <WorldClock toolbar={toolbar} />;
};

export default ClockApp;

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Computer, Loader2, Moon, Sun } from "lucide-react";
import { toast } from "@/lib/toast";
import { RetroButton } from "@/components/ui/RetroButton";
import { Segmented } from "@/components/ui/Segmented";
import { useGlassKit } from "@/lib/glassKit";
import { CustomIcon } from "@/components/window/CustomIcon";
import { useTheme } from "@/hooks/useTheme";
import { PALM_FRAME_QUERY, THEMES, THEME_IDS, supportsAppearance, type Appearance, type ThemeId } from "@/lib/theme";

/**
 * True when switching to `next` would resize every open window: a one-window
 * theme taking over from free-floating windows, or a framed one (Palm) shrinking
 * the desktop into its phone frame, which it only does where the frame shows.
 */
const resizesWindows = (next: ThemeId, current: ThemeId) => {
  if (THEMES[next].layout !== "palm") return false;
  if (!THEMES[next].phoneFrame) return THEMES[current].layout !== "palm";
  return !THEMES[current].phoneFrame
    && typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia(PALM_FRAME_QUERY).matches;
};

/** What the switch does to the desktop, and the way back, in the picker's words. */
const switchWarning = (next: ThemeId) => {
  const name = THEMES[next].name;
  return THEMES[next].phoneFrame
    ? {
      intro: `${name} is a handheld theme, made for a phone. On this screen the desktop shrinks to a phone-sized frame in the middle, and every open window is resized to fit it.`,
      wayBack: "Config, or the search beside the clock, brings the full desktop back with any other theme.",
    }
    : {
      intro: `${name} is a text-mode theme, and text mode shows one window at a time. Every open window is resized to fill the screen, and the line at the bottom switches between them.`,
      wayBack: "Config, or the search beside the clock, brings the floating windows back with any other theme.",
    };
};

/**
 * The double check before a one-window theme takes over the desktop: every
 * window is resized (and under Palm the desktop shrinks to a phone-sized
 * frame), which is a surprise to someone who only wanted to see the theme.
 */
const SwitchConfirm = ({ next, current, onConfirm, onCancel }: {
  next: ThemeId;
  current: ThemeId;
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  const cancelRef = useRef<HTMLButtonElement>(null);
  // Glass asks with the kit's alert, which owns its focus and Escape.
  const kit = useGlassKit();

  useEffect(() => {
    if (kit) return;
    cancelRef.current?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onCancel();
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [kit, onCancel]);

  const name = THEMES[next].name;
  const { intro, wayBack } = switchWarning(next);
  if (kit) {
    return (
      <kit.KitAlert
        title={`Switch to ${name}?`}
        message={<><span className="block">{intro}</span><span className="mt-2 block">{wayBack}</span></>}
        cancel={`Keep ${THEMES[current].name}`}
        confirm={`Switch to ${name}`}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );
  }
  return createPortal(
    <div
      className="system-dialog-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        className="window-surface system-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="switch-confirm-title"
        aria-describedby="switch-confirm-text"
      >
        <div className="window-titlebar">
          <CustomIcon iconType="config" className="h-4 w-4" />
          <span id="switch-confirm-title" className="flex-1 truncate">Switch to {name}?</span>
        </div>
        <div id="switch-confirm-text" className="system-dialog-body">
          <p>{intro}</p>
          <p>{wayBack}</p>
        </div>
        <div className="system-dialog-actions">
          <RetroButton ref={cancelRef} onClick={onCancel}>Keep {THEMES[current].name}</RetroButton>
          <RetroButton variant="primary" onClick={onConfirm}>Switch to {name}</RetroButton>
        </div>
      </div>
    </div>,
    document.body,
  );
};

/**
 * Miniature desktop drawn entirely by base CSS, so every theme can be
 * previewed before its stylesheet has been downloaded.
 */
export const ThemeSwatch = ({ theme }: { theme: ThemeId }) => (
  <span className="theme-swatch" data-swatch={theme} aria-hidden="true">
    <span className="theme-swatch-window">
      <span className="theme-swatch-titlebar">
        <span />
        <i /><i /><i />
      </span>
      <span className="theme-swatch-body">
        <span className="theme-swatch-line" />
        <span className="theme-swatch-line theme-swatch-line-short" />
        <span className="theme-swatch-button" />
      </span>
    </span>
    <span className="theme-swatch-taskbar"><span /></span>
  </span>
);

export const ThemePicker = ({ onPick }: { onPick?: (theme: ThemeId) => void }) => {
  const { theme, pendingTheme, setTheme, prefetchTheme } = useTheme();
  const [confirming, setConfirming] = useState<ThemeId | null>(null);

  const apply = (id: ThemeId) => {
    onPick?.(id);
    setTheme(id).catch(() => {
      toast.error(`Could not load the ${THEMES[id].name} theme.`, {
        description: "Check the connection and try again.",
      });
    });
  };

  const choose = (id: ThemeId) => {
    if (resizesWindows(id, theme)) setConfirming(id);
    else apply(id);
  };

  return (
    <>
    {confirming && (
      <SwitchConfirm
        next={confirming}
        current={theme}
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          setConfirming(null);
          apply(confirming);
        }}
      />
    )}
    <div className="theme-picker" role="radiogroup" aria-label="Desktop theme">
      {THEME_IDS.map((id) => {
        const definition = THEMES[id];
        const active = theme === id;
        const pending = pendingTheme === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            className="theme-picker-option"
            title={definition.tagline}
            data-active={active || undefined}
            data-pending={pending || undefined}
            onPointerEnter={() => prefetchTheme(id)}
            onFocus={() => prefetchTheme(id)}
            onClick={() => choose(id)}
          >
            <ThemeSwatch theme={id} />
            <span className="theme-picker-label">
              <strong>{definition.name}</strong>
              {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : active ? <Check className="h-3 w-3" /> : null}
            </span>
          </button>
        );
      })}
    </div>
    </>
  );
};

const APPEARANCE_OPTIONS: Array<{ value: Appearance; label: string; icon: typeof Sun }> = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "Auto", icon: Computer },
];

export const AppearancePicker = () => {
  const { theme, appearance, setAppearance } = useTheme();
  const enabled = supportsAppearance(theme);

  return (
    <div className="theme-appearance">
      <Segmented
        className="config-theme-grid"
        joined={false}
        label="Color mode"
        value={appearance}
        options={APPEARANCE_OPTIONS.map(({ value, label, icon: Icon }) => ({
          id: value,
          icon: <Icon className="h-4 w-4" />,
          label,
          disabled: !enabled,
        }))}
        onChange={setAppearance}
      />
      {!enabled && (
        <p className="config-help-text">
          {THEMES[theme].name} uses its original palette. Color mode applies to themes with light and dark variants.
        </p>
      )}
    </div>
  );
};

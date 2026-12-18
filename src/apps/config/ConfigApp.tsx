import React, { useEffect, useRef, useState } from "react";
import {
  AppWindow,
  Bell,
  Bug,
  Cat,
  CheckCircle,
  Copy,
  Database,
  Image,
  Monitor,
  Palette,
  Power,
  LayoutGrid,
  RefreshCw,
  ServerCog,
  Sparkles,
  SunMoon,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import { cn, scrollIntoViewWithin } from "@/lib/utils";
import {
  DEFAULT_CRT_SETTINGS,
  DEFAULT_DESKTOP_SETTINGS,
  DEFAULT_WINDOW_SETTINGS,
  useUserSettings,
  type CrtSettings,
  type DesktopSettings,
  type WindowSettings,
} from "@/hooks/useUserSettings";
import { launcherShortcutLabel } from "@/lib/launcher";
import { WALLPAPER_PRESETS, rememberWallpaper, wallpaperLabel } from "@/config/wallpapers";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { DESKTOP_ICON_ORDER_RESET_EVENT } from "@/lib/desktopIconOrder";
import { useTheme } from "@/hooks/useTheme";
import { THEMES } from "@/lib/theme";
import { AppearancePicker, ThemePicker } from "@/components/system/ThemePicker";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Segmented } from "@/components/ui/Segmented";
import { WindowLayout } from "@/components/window/WindowLayout";
import { RetroButton } from "@/components/ui/RetroButton";
import { Toggle } from "@/components/ui/Toggle";
import { RangeInput } from "@/components/ui/RangeInput";
import { toast } from "@/lib/toast";
import { useApplicationLauncher } from "@/hooks/useApplicationLauncher";
import { copyText } from "@/lib/clipboard";
import {
  clearCache,
  getUsageStats,
  isStorageAvailable,
  resetUsageStats,
  type UsageStats,
} from "@/lib/storage";
import { rebootSystem, requestSystemUpdateCheck, SYSTEM_VERSION } from "@/lib/system";
import onekoDefault from "@/assets/oneko.gif";
import onekoDark from "@/assets/oneko-dark.gif";

type ConfigCategory = "style" | "desktop" | "effect" | "system" | "debug";

const CONFIG_CATEGORIES: Array<{
  id: ConfigCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "style", label: "Style", icon: Palette },
  { id: "desktop", label: "Desktop", icon: AppWindow },
  { id: "effect", label: "Effect", icon: Sparkles },
  { id: "system", label: "System", icon: ServerCog },
  { id: "debug", label: "Debug", icon: Bug },
];

const isConfigCategory = (value: unknown): value is ConfigCategory => (
  CONFIG_CATEGORIES.some((category) => category.id === value)
);

/** How long a setting opened from elsewhere (a toast, the desktop menu) stays outlined. */
const HIGHLIGHT_MS = 1800;

interface ConfigAppProps {
  /** Category to open; the share link carries it as `?tab=`. */
  initialCategory?: string;
  /** A section id (`data-setting`) to scroll to and outline briefly. */
  focusSetting?: string;
  onPropsChange?: (props: Record<string, unknown>) => void;
}


const ConfigSection = ({
  title,
  icon: Icon,
  children,
  id,
  highlighted = false,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  /** Lets a toast or menu open Config scrolled to this section. */
  id?: string;
  highlighted?: boolean;
}) => (
  <section className="config-section" data-setting={id} data-highlight={highlighted || undefined}>
    <h2 className="config-section-title">
      <Icon className="h-4 w-4" />
      {title}
    </h2>
    <div className="config-section-body">{children}</div>
  </section>
);

/** A row of exclusive choices, drawn as joined buttons. */
const ChoiceSetting = <T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: Array<{ id: T; label: string; title?: string }>;
  onChange: (value: T) => void;
}) => (
  <div className="config-choice">
    <span className="config-choice-label">{label}</span>
    <Segmented className="config-segmented" label={label} value={value} options={options} onChange={onChange} />
  </div>
);

const RangeSetting = ({
  label,
  value,
  min = 0,
  max = 100,
  suffix = "%",
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  suffix?: string;
  onChange: (value: number) => void;
}) => (
  <label className="config-range-setting">
    <span>{label}: {value}{suffix}</span>
    <RangeInput min={min} max={max} value={value} onChange={onChange} />
  </label>
);

export const ConfigApp: React.FC<ConfigAppProps> = ({ initialCategory, focusSetting, onPropsChange }) => {
  const { theme, appearance, colorScheme } = useTheme();
  const { settings, updateSetting } = useUserSettings();
  const openApplication = useApplicationLauncher();
  const online = useOnlineStatus();
  const [activeCategory, setActiveCategory] = useState<ConfigCategory>(() => (
    isConfigCategory(initialCategory) ? initialCategory : "style"
  ));
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // A running Config receives new launch props when opened again from a toast or menu.
  useEffect(() => {
    if (isConfigCategory(initialCategory)) setActiveCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    onPropsChange?.({ initialCategory: activeCategory, focusSetting: undefined });
  }, [activeCategory, onPropsChange]);

  useEffect(() => {
    if (!focusSetting) return;
    const frame = requestAnimationFrame(() => {
      const section = contentRef.current?.querySelector<HTMLElement>(`[data-setting="${CSS.escape(focusSetting)}"]`);
      if (!section) return;
      scrollIntoViewWithin(section, { block: "start" });
      setHighlighted(focusSetting);
    });
    const timer = setTimeout(() => setHighlighted(null), HIGHLIGHT_MS);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [focusSetting, activeCategory]);
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState("");
  const [customError, setCustomError] = useState("");
  const [stats, setStats] = useState<UsageStats | null>(null);
  const [isClearing, setIsClearing] = useState(false);
  const [debugOutlines, setDebugOutlines] = useState(() => (
    document.documentElement.classList.contains("debug-layout-outlines")
  ));

  const loadStats = async () => {
    try {
      setStats(await getUsageStats());
    } catch (error) {
      console.error("[ConfigApp] Failed to load stats:", error);
    }
  };

  useEffect(() => {
    void loadStats();
  }, []);

  // Pictures added by address stay on offer. One chosen before the history existed is still shown.
  const history = settings.wallpaperHistory ?? [];
  const isPreset = (url: string) => WALLPAPER_PRESETS.some((preset) => preset.url === url);
  const added = settings.wallpaper && !isPreset(settings.wallpaper) && !history.includes(settings.wallpaper)
    ? [settings.wallpaper, ...history]
    : history;
  const themeWallpaper = THEMES[theme].wallpaper;

  const handleCustomWallpaper = () => {
    const url = customWallpaperUrl.trim();
    if (!url) {
      setCustomError("Enter the address of a picture");
      return;
    }

    try {
      new URL(url);
    } catch {
      setCustomError("That is not a web address");
      return;
    }
    updateSetting("wallpaper", url);
    updateSetting("wallpaperHistory", rememberWallpaper(added, url));
    setCustomWallpaperUrl("");
    setCustomError("");
  };

  const forgetWallpaper = (url: string) => {
    updateSetting("wallpaperHistory", added.filter((entry) => entry !== url));
    if (settings.wallpaper === url) updateSetting("wallpaper", undefined);
  };

  /** A picture's tile; `url` undefined is the theme's own desktop. */
  const wallpaperTile = (url: string | undefined, name: string, onForget?: () => void) => {
    const active = (settings.wallpaper || undefined) === url;
    const picture = url ?? themeWallpaper;
    return (
      <div key={url ?? "theme"} className="config-wallpaper-tile">
        <button
          type="button"
          className="config-wallpaper-option"
          data-active={active || undefined}
          aria-pressed={active}
          onClick={() => updateSetting("wallpaper", url)}
          title={name}
        >
          <span
            className={picture ? undefined : "config-wallpaper-pattern"}
            style={picture ? { backgroundImage: `url("${picture}")` } : undefined}
          />
          {active && <CheckCircle className="h-4 w-4" />}
        </button>
        <span className="config-wallpaper-name text-xs">{name}</span>
        {onForget && (
          <button type="button" className="config-wallpaper-forget" aria-label={`Remove ${name}`} title="Remove from the list" onClick={onForget}>
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        )}
      </div>
    );
  };

  const handleClearCache = async () => {
    setIsClearing(true);
    try {
      await clearCache();
      await loadStats();
      toast.success("API cache cleared.");
    } catch (error) {
      console.error("[ConfigApp] Failed to clear cache:", error);
      toast.error("Failed to clear API cache.");
    } finally {
      setIsClearing(false);
    }
  };

  const handleResetStats = async () => {
    setIsClearing(true);
    try {
      await resetUsageStats();
      await loadStats();
      toast.success("Usage statistics reset.");
    } catch (error) {
      console.error("[ConfigApp] Failed to reset stats:", error);
      toast.error("Failed to reset usage statistics.");
    } finally {
      setIsClearing(false);
    }
  };

  const getDiagnostics = () => ({
    version: SYSTEM_VERSION,
    theme: { theme, appearance, colorScheme },
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    online,
    indexedDB: isStorageAvailable(),
    openCacheStats: stats,
    verboseCacheLogging: settings.debug?.verboseCacheLogging ?? false,
    userAgent: navigator.userAgent,
    timestamp: new Date().toISOString(),
  });

  const copyDiagnostics = () => copyText(JSON.stringify(getDiagnostics(), null, 2), { what: "Diagnostics" });

  const toggleDebugOutlines = () => {
    const nextValue = !debugOutlines;
    document.documentElement.classList.toggle("debug-layout-outlines", nextValue);
    setDebugOutlines(nextValue);
  };

  const crt = { ...DEFAULT_CRT_SETTINGS, ...settings.crt };
  const updateCrt = (update: Partial<CrtSettings>) => {
    updateSetting("crt", { ...crt, ...update });
  };

  const windowPrefs: WindowSettings = { ...DEFAULT_WINDOW_SETTINGS, ...settings.windows };
  const updateWindows = (update: Partial<WindowSettings>) => {
    updateSetting("windows", { ...windowPrefs, ...update });
  };

  const desktop: DesktopSettings = { ...DEFAULT_DESKTOP_SETTINGS, ...settings.desktop };
  const updateDesktop = (update: Partial<DesktopSettings>) => {
    updateSetting("desktop", { ...desktop, ...update });
  };

  const updateOneko = (update: Partial<NonNullable<typeof settings.oneko>>) => {
    updateSetting("oneko", {
      enabled: settings.oneko?.enabled ?? false,
      hasBeenAsked: true,
      speed: settings.oneko?.speed ?? 10,
      variant: settings.oneko?.variant ?? "default",
      ...update,
    });
  };

  return (
    <WindowLayout className="config-window-layout" hasPadding={false} isScrollable={false}>
      <div className="config-layout">
        <nav
          className="config-sidebar"
          aria-label="Configuration categories"
          aria-orientation="vertical"
          role="tablist"
        >
          {CONFIG_CATEGORIES.map(({ id, label, icon: Icon }) => (
            <RetroButton
              key={id}
              size="sm"
              active={activeCategory === id}
              className="config-category-button"
              role="tab"
              aria-selected={activeCategory === id}
              onClick={() => setActiveCategory(id)}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </RetroButton>
          ))}
        </nav>

        <div ref={contentRef} className="config-content scrollable-area">
          {activeCategory === "style" && (
            <div className="config-category-content">
              <ConfigSection title="Theme" icon={Palette}>
                <ThemePicker />
                <p className="config-help-text">
                  {THEMES[theme].description}
                  {THEMES[theme].credit && (
                    <>
                      {" "}Based on{" "}
                      <a href={THEMES[theme].credit.url} target="_blank" rel="noopener noreferrer">
                        {THEMES[theme].credit.label}
                      </a>
                      {THEMES[theme].credit.license ? ` (${THEMES[theme].credit.license}).` : "."}
                    </>
                  )}
                </p>
              </ConfigSection>

              <ConfigSection title="Color mode" icon={SunMoon}>
                <AppearancePicker />
              </ConfigSection>

              <ConfigSection title="Wallpaper" icon={Image} id="wallpaper" highlighted={highlighted === "wallpaper"}>
                <div className="config-wallpaper-current">
                  <div className="config-wallpaper-preview">
                    {settings.wallpaper || themeWallpaper ? (
                      <div style={{ backgroundImage: `url("${settings.wallpaper || themeWallpaper}")` }} />
                    ) : (
                      <div className="config-wallpaper-pattern" />
                    )}
                  </div>
                  <div className="config-wallpaper-caption">
                    <strong>{settings.wallpaper ? wallpaperLabel(settings.wallpaper) : `${THEMES[theme].name} default`}</strong>
                    <span className="text-xs">
                      {settings.wallpaper ? "Shown under every theme." : "Each theme brings its own desktop."}
                    </span>
                  </div>
                </div>

                <div className="config-wallpaper-grid">
                  {wallpaperTile(undefined, "Theme default")}
                  {WALLPAPER_PRESETS.map((wallpaper) => wallpaperTile(wallpaper.url, wallpaper.name))}
                </div>

                {added.length > 0 && (
                  <>
                    <div className="config-setting-heading"><span>Your pictures</span></div>
                    <div className="config-wallpaper-grid">
                      {added.map((url) => wallpaperTile(url, wallpaperLabel(url), () => forgetWallpaper(url)))}
                    </div>
                  </>
                )}

                <label className="config-input-label">
                  <span>Add a picture by address</span>
                  <div className="app-joined-control">
                    <input
                      type="url"
                      value={customWallpaperUrl}
                      onChange={(event) => {
                        setCustomWallpaperUrl(event.target.value);
                        setCustomError("");
                      }}
                      onKeyDown={(event) => { if (event.key === "Enter") handleCustomWallpaper(); }}
                      placeholder="https://example.com/image.jpg"
                      className="search-input"
                    />
                    <RetroButton onClick={handleCustomWallpaper}>Add</RetroButton>
                  </div>
                  {customError && <small className="config-error">{customError}</small>}
                </label>
              </ConfigSection>
            </div>
          )}

          {activeCategory === "desktop" && (
            <div className="config-category-content">
              <ConfigSection title="Windows" icon={AppWindow} id="title-double-click" highlighted={highlighted === "title-double-click"}>
                <ChoiceSetting
                  label="Double-click on a title bar"
                  value={windowPrefs.titleDoubleClick}
                  options={[
                    { id: "maximize", label: "Maximize", title: "Fill the desktop; double-click again to restore" },
                    { id: "shade", label: "Shade", title: "Roll the window up to its title bar" },
                  ]}
                  onChange={(titleDoubleClick) => updateWindows({ titleDoubleClick })}
                />
                <p className="config-help-text">
                  Shade rolls a window up to its title bar; double-click again to unroll it. The window menu (the title-bar icon, or a right-click on the title bar or taskbar) offers both either way.
                  Drag a window to the desktop's edge, or hold Alt while dragging, to snap it to a half or a quarter of the screen.
                </p>
              </ConfigSection>

              <ConfigSection title="Desktop icons" icon={LayoutGrid} id="desktop-icons" highlighted={highlighted === "desktop-icons"}>
                <ChoiceSetting
                  label="Icon size"
                  value={desktop.iconSize}
                  options={[
                    { id: "s", label: "Small" },
                    { id: "m", label: "Medium" },
                    { id: "l", label: "Large" },
                  ]}
                  onChange={(iconSize) => updateDesktop({ iconSize })}
                />
                <Toggle className="config-checkbox-row" checked={desktop.showIcons} onChange={(checked) => updateDesktop({ showIcons: checked })}>
Show desktop icons
</Toggle>
                <Toggle className="config-checkbox-row" checked={desktop.snapToGrid} onChange={(checked) => updateDesktop({ snapToGrid: checked })}>
Snap to grid
</Toggle>
                <div className="config-action-stack">
                  <RetroButton onClick={() => window.dispatchEvent(new Event(DESKTOP_ICON_ORDER_RESET_EVENT))}>
                    <LayoutGrid className="h-4 w-4" /> Tidy up
                  </RetroButton>
                </div>
                <p className="config-help-text">
                  With snapping off, icons stay wherever you drop them. Tidy up puts them back in their original order.
                  Hidden icons are still a right-click on the desktop, the system menu, or {launcherShortcutLabel()} away.
                </p>
              </ConfigSection>
            </div>
          )}

          {activeCategory === "effect" && (
            <div className="config-category-content">
              <ConfigSection title="Oneko" icon={Cat}>
                <Toggle className="config-checkbox-row" checked={settings.oneko?.enabled ?? false} onChange={(checked) => updateOneko({ enabled: checked })}>
Enable cursor follower
</Toggle>

                <RangeSetting
                  label="Speed"
                  value={settings.oneko?.speed ?? 10}
                  min={1}
                  max={20}
                  suffix=""
                  onChange={(speed) => updateOneko({ speed })}
                />

                <div className="config-oneko-grid">
                  {([
                    { id: "default" as const, label: "White", image: onekoDefault },
                    { id: "dark" as const, label: "Black", image: onekoDark },
                  ]).map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      className="config-oneko-option"
                      data-active={(settings.oneko?.variant ?? "default") === variant.id || undefined}
                      onClick={() => updateOneko({ variant: variant.id })}
                    >
                      <span
                        style={{
                          backgroundImage: `url(${variant.image})`,
                          backgroundPosition: "-96px -96px",
                        }}
                      />
                      {variant.label}
                    </button>
                  ))}
                </div>
              </ConfigSection>

              <ConfigSection title="CRT" icon={Monitor}>
                <Toggle className="config-checkbox-row" checked={crt.enabled} onChange={(checked) => updateCrt({ enabled: checked })}>
Enable CRT effect
</Toggle>

                <RangeSetting label="Scanlines" value={crt.scanlines} onChange={(scanlines) => updateCrt({ scanlines })} />
                <RangeSetting label="Flicker" value={crt.flicker} onChange={(flicker) => updateCrt({ flicker })} />
                <RangeSetting label="RGB offset" value={crt.rgbOffset} onChange={(rgbOffset) => updateCrt({ rgbOffset })} />
                <RangeSetting label="Curvature" value={crt.curvature} onChange={(curvature) => updateCrt({ curvature })} />
              </ConfigSection>
            </div>
          )}

          {activeCategory === "system" && (
            <div className="config-category-content">
              <ConfigSection title="System" icon={ServerCog}>
                <dl className="config-system-info">
                  <div><dt>Version</dt><dd>v{SYSTEM_VERSION}</dd></div>
                  <div><dt>Update channel</dt><dd>stable</dd></div>
                  <div><dt>Connection</dt><dd>{online ? "online" : "offline"}</dd></div>
                </dl>

                <div className="config-action-stack">
                  <RetroButton onClick={requestSystemUpdateCheck}>
                    <RefreshCw className="h-4 w-4" /> Check for updates
                  </RetroButton>
                  <RetroButton onClick={() => void rebootSystem("manual system reboot from Config")}>
                    <Power className="h-4 w-4" /> Reboot system
                  </RetroButton>
                </div>
                <p className="config-help-text">
                  Reboot clears browser Cache Storage, unregisters service workers, and reloads the latest system code through the boot screen.
                </p>
              </ConfigSection>
            </div>
          )}

          {activeCategory === "debug" && (
            <div className="config-category-content">
              <ConfigSection title="Debug tools" icon={Bug}>
                <Toggle className="config-checkbox-row" checked={settings.debug?.verboseCacheLogging ?? false} onChange={(checked) => updateSetting("debug", {
                      verboseCacheLogging: checked,
                    })}>
Verbose cache logging
</Toggle>
                <div className="config-debug-actions">
                  <RetroButton onClick={() => toast("Test notification", { description: "Toast rendering is working." })}>
                    <Bell className="h-4 w-4" /> Test notification
                  </RetroButton>
                  <RetroButton onClick={() => void copyDiagnostics()}>
                    <Copy className="h-4 w-4" /> Copy diagnostics
                  </RetroButton>
                  <RetroButton onClick={() => openApplication("Console", { props: { run: "logs" } })}>
                    <Terminal className="h-4 w-4" /> Watch system log
                  </RetroButton>
                  <RetroButton onClick={() => console.info("[Debug] Diagnostics", getDiagnostics())}>
                    <Bug className="h-4 w-4" /> Log diagnostics
                  </RetroButton>
                  <RetroButton active={debugOutlines} onClick={toggleDebugOutlines}>
                    <Monitor className="h-4 w-4" /> Layout outlines
                  </RetroButton>
                </div>
              </ConfigSection>

              <ConfigSection title="Cache and usage" icon={Database}>
                {stats && (
                  <dl className="config-stats-grid">
                    <div><dt>Requests</dt><dd>{stats.totalRequests}</dd></div>
                    <div><dt>Cache hits</dt><dd>{stats.cacheHits}</dd></div>
                    <div><dt>Cache misses</dt><dd>{stats.cacheMisses}</dd></div>
                    <div>
                      <dt>Hit rate</dt>
                      <dd>
                        {stats.cacheHits + stats.cacheMisses > 0
                          ? `${Math.round((stats.cacheHits / (stats.cacheHits + stats.cacheMisses)) * 100)}%`
                          : "N/A"}
                      </dd>
                    </div>
                  </dl>
                )}

                {stats && Object.keys(stats.requestsByApp).length > 0 && (
                  <div className="config-request-list">
                    {Object.entries(stats.requestsByApp).map(([app, count]) => (
                      <span key={app}>{app}: {count}</span>
                    ))}
                  </div>
                )}

                <div className="config-debug-actions">
                  <ConfirmButton
                    disabled={isClearing}
                    onConfirm={handleClearCache}
                    icon={<Trash2 className="h-4 w-4" />}
                    label="Clear API cache"
                    confirmLabel="Confirm clear"
                  />
                  <ConfirmButton
                    disabled={isClearing}
                    onConfirm={handleResetStats}
                    icon={<RefreshCw className={cn("h-4 w-4", isClearing && "animate-spin")} />}
                    label="Reset statistics"
                    confirmLabel="Confirm reset"
                  />
                </div>
              </ConfigSection>
            </div>
          )}
        </div>
      </div>
    </WindowLayout>
  );
};

export default ConfigApp;

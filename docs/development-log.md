# Development log

Session-by-session engineering notes, newest first. The short, user-facing release notes live in `src/apps/about/changelog.ts` (shown in About › Changelog); this file keeps the detail: what changed, where, and why.

Add an entry here for every version bump.

### Session: 4.0.0 — the release of everything since 3.4.0 (2026-12-23)

3.5.0 and 3.6.0 were never pushed: `main` went from 3.4.0 to this in one deploy, so their entries below are the detail of this release. The major number marks the size of it (React 19, a tenth theme, one theme retired, the Console rewritten, every theme's apps redrawn), not a break in any saved data: window sessions, settings, notes and the theme preference carry over, and a stored `386` opens TUI.

*   **Version**: `package.json` and the OpenAPI document's `info.version` are 4.0.0 (the document had stayed at 3.5.0; `/api/neodb/reviews` was already in it).
*   **Changelog**: the 4.0.0 entry in `changelog.ts` is the user-facing summary; the three lines of the 3.6.0 entry that were not about the DOS theme (live glass, Clock's tabs, `rm`) moved into it.
*   **Glass notifications** (`src/components/ui/sonner.tsx`, `theme.css`): one 344 px card for every notice (the screen's width less its margins on a phone), the system icon, a one-line title over three clamped lines, actions stacked at the right, a close mark on the corner under the pointer (touch swipes). sonner writes its width inline, so the toaster's is set with `!important`; cards are listed (`expand`), since clear cards fanned over each other smeared, and sit on the menu's thick glass.
*   **Reduced transparency in dark**: each live-glass surface sets its translucent tone at a higher weight than the media rule, so the rule's solid background is `!important`.
*   **Verified before the bump** (headless Chrome on the real GPU, 2x): with the WebGL surfaces deleted, the launcher, notifications and the switch alert draw in light and dark with no canvas outside a window; at 390x844 the Dock, system menu, launcher and notices stay on screen; opening the system or a context menu drops no frame at 1440x900 or 2560x1440, the launcher's first opening has one 50-67 ms frame. Not verified: Safari's and Firefox's frost fallback, and real long reviews in Shelf (the route deploys with this release).

### Session: 3.6.0 — One DOS theme, one window at a time (2026-12-15)

*   **Glass over the page is an SVG filter, not a photograph (2026-12-18)**: the kit's clear glass redraws the DOM behind it into a canvas for WebGL to bend, so the Dock lagged a scroll by up to a second, froze GIFs, and needed 250 lines of pacing in `kit.tsx` (`gateBackdrop`) to stay off the main thread. Everything that floats over the live page (Dock, menu and dropdown cards, the launcher's field, notifications, the switch alert) now sits on `LiveGlass` (`src/themes/glass/liveGlass.tsx`): `backdrop-filter: blur() url(#filter) saturate()`, the filter an `feDisplacementMap` per colour channel over a generated rim map, written in a layout effect so the bend is there on the first frame. Chromium bends the real backdrop in the compositor; Safari and Firefox ignore the `url()` and keep frost and rim. Measured on the prototype (M1 Pro, 2x, an image grid scrolled under the Dock, 4 s): frames over 33 ms 11–15 → 6–8 at 1440×900, script 421–483 ms → 186–191 ms. A full-width strip of the same glass dropped 31–42 frames, so the menu bar stays plain. Learned on the way: Chrome computes no backdrop filter on an element whose opacity is animating (menus fade no more), and a submenu inside a backdrop-filtered card can only filter that card (the glass is a layer behind the rows). glisse was tried first and dropped: it waits 600 ms of quiet before bending and gives its inner layers no bend. With no glass left picturing the page (18 apps open, light and dark: none), the pacing code, the kit's Dock, toaster, alert and menu card adapters, and Are.na's CORS tile requests are deleted. Kept from the kit: the launcher's GlassSearch for its field motion (its canvas hidden and never painted), and every in-window control.

*   **Single-window layouts lose their window controls**: under Palm and TUI a window has only Close in its title bar, its menu is Share Window and Close (`buildWindowMenu`'s `singleWindow`), and a title double-click does nothing.
*   **`rm` behaves like rm** (`src/apps/console/rm.ts`, tested): `rm` and `rm -rf` ask for an operand, `rm -rf /` is denied permission, `sudo rm -rf /` meets the root failsafe, and only `sudo rm -rf --no-preserve-root /` or `sudo rm -rf /*` takes the system down. It is no longer listed in `help`. `sudo` before any other command runs it; an unknown command answers `name: command not found`.
*   **A way back from the panic**: the song opens in a new tab, and returning to the panic tab restarts for real. The first boot after a panic (that restart, or a reload) opens the Console, which says so once.

The two DOS-era text-mode themes, `tui` (TuiCss) and `386` (BOOTSTRA.386), are one theme, `tui`, and it is a one-window, full-screen layout: a DOS text-mode program never had free-floating overlapping windows.

*   **How much the layout assumed "palm = framed phone"**: very little. `layout === 'palm'` was read in five places (`Desktop.tsx` twice for the bars and once for the overlay root, `DraggableWindow.tsx` for `fillsScreen`, `DesktopIcons.tsx` for the grid, `ThemePicker.tsx` for the confirmation), no stylesheet keys on `data-layout="palm"`, and the phone frame itself is CSS in Palm's stylesheet. Only two of the five meant "framed": the overlay root and the confirmation. So the layout value stays, and a registry flag, `phoneFrame`, carries the frame: `Desktop.tsx` contains the overlay root only for a theme with the flag, and the picker's rule reads it. No code was forked; `PalmBar`/`PalmTabBar` draw TUI's menu bar and status line from TUI's stylesheet.
*   **The registry** (`src/lib/theme.ts`, `index.html`): `386` is gone from `ThemeId`, `THEMES`, `THEME_IDS` and the pre-paint maps; `tui` is `layout: 'palm'` without `phoneFrame`, and its `themeColor` is the menu bar's grey, the colour at the top of the page. `RETIRED_THEMES` (`{ '386': 'tui' }`) and `resolveThemeId` map a stored preference or a `?theme=386` link to the successor; the pre-paint script carries the same `retired` map, so the first paint is already TUI (checked with a MutationObserver from the first script on: the root never carries `lok`). `theme.test.ts` checks the map against the script and that only a one-window theme asks for the frame.
*   **The merged look** (`src/themes/tui/theme.css`): TUI is the base (the `░` desktop, blue windows, white double-line frames, green buttons with block shadows). From 386: fields and readouts are cyan with white text; every command in a menu, the window name in the menu bar and the keys in the status line have a red hot-key letter; dialogs are grey with black text and a black double frame. A grey surface is a token scope, `:is(.system-dialog, .calendar-panel, .launcher-panel)`, that turns round the tokens which assume white on blue (`--c-face`, `--text-color`, `--text-secondary`, `--log-muted`, `--link-color`, `--tv-frame` for the frame's line), so the calendar no longer shows white on grey. The launcher's question is typed into a cyan field. Everything stays in the VGA palette and the one VGA face on its 16 px cell.
*   **Nothing of BOOTSTRA.386 is left**: none of its code and neither font (Fixedsys Excelsior went with it), so `src/themes/386/` and its licence files are deleted and the credit is removed from the registry, `NOTICE.md`, the README and About, as the notice rules ask. What was carried over is a look in TUI's own palette.
*   **One window at a time**: `.draggable-window:not(.is-active, .is-transitioning)` is `visibility: hidden` (react-rnd sets `display` inline, so a `display: none` rule there does nothing, which is also true of Palm's; a hidden window keeps its size for apps that measure themselves). The maximize control is hidden, the title stays centred in the top border between `[■]` and `[↓]`.
*   **Status line** (`.palm-tabbar` under TUI): `Alt-0 Home`, then `Alt-1`… the open windows by CSS counter, the one on screen in green. The keys are real: the Alt+1..9 listener moved out of `Taskbar.tsx` into `src/hooks/useWindowHotkeys.ts`, which `PalmTabBar` also uses with Alt+0 for Home, so Palm gets them too. A tenth window shows no key, since it has none.
*   **Confirmation** (`ThemePicker.tsx`): `HandheldConfirm` became `SwitchConfirm`, and `resizesWindows` decides: a one-window theme without the frame asks whenever the current theme has free-floating windows, on any screen; a framed one asks on a large screen unless the current theme is framed too (so TUI to Palm asks, Palm to TUI does not). The copy comes from `switchWarning`, one text for the frame and one for text mode; Glass shows it in its alert as before. BIOS setup and the console's `theme` command still switch without asking, as they do for Palm.
*   **Kernel panic**: TUI takes 386's DOS critical error ("Not ready reading drive C / Abort, Retry, Fail?") in the VGA face; the Amiga Guru Meditation it used before is removed with its styles, since no theme shows it.
*   **Fixed on the way**: muted text (`--log-muted`) was dark grey on blue and is the VGA grey; the page under a tab strip took the selected tab's grey, which left Chance white on grey, and is the window's blue; a glyph-only button (Chance's "Add a coin") had no room for its glyph.
*   **Not changed**: the first-run setup window stays blue (its checkboxes and sliders are drawn for blue); Palm's own inert `display: none` rule; the layout value is still called `palm`.

### Session: 3.5.0 — Glass, on Liquid Glass UI (2026-12-10)

A new theme, `glass`: a desktop in the manner of macOS 27, in light and dark, on the lok layout with classic chrome, whose controls are [Liquid Glass UI](https://liquidglass.onemorethink.dev)'s own components.

*   **React 19** (`package.json`): the kit's components and UI SDK (`@ui-sdk/core`, `@ui-sdk/react`) need it. Every dependency already accepted 19; react-rnd passes react-draggable a `nodeRef`, so the removal of `findDOMNode` costs nothing. Dragging and resizing were checked in the running app.
*   **The kit** (`src/themes/glass/liquid-glass/`): all of it, vendored verbatim (MIT); ESLint and the shared-helper scans skip it. A first draft vendored only the engine and drew the rest with CSS and an SVG refraction filter of its own (`lens.ts`); that broke the kit's first rule (never re-implement the engine) and put glass on panels rather than controls, and it was replaced.
*   **Tailwind v4 beside v3** (`scripts/glass-kit-css.mjs`, `kit.css`, `kit.test.ts`): the kit is written for v4. The script compiles its classes and those of `src/themes/glass/` with v4, unlayered and inside `@scope (.lg-kit)`, so they reach only kit markup; v4's theme variables and `@property` registrations do not clash with lok's. The test fails when `kit.css` is stale. UI SDK popups open in the browser's top layer but stay in place in the DOM, so the scope still reaches menus, lists and dialogs.
*   **Adapters** (`src/themes/glass/kit.tsx`, `src/lib/glassKit.tsx`): the kit, UI SDK and `kit.css` are one lazy chunk (121 KB gzip), loaded only under Glass. While it is there the shared primitives render its components: RetroButton as GlassButton (tinted on a window's flat panel), ControlGroup as GlassButtonGroup, Segmented and TabStrip as GlassTabs (an option's `icon` is the tab's icon), Toggle as Switch or Checkbox, RangeInput as RangeSlider, Select as GlassSelect (groups flattened), AppMenu and ContextMenu as UI SDK's Menu with the kit's GlassMenu parts on its glass card (anchored at the menu bar's button or the pointer; the card never scrolls, its list does), the launcher as GlassSearch (lok's groups as layers, ranked by lok's fuzzy match), the Dock as GlassButtonGroup, and the handheld confirmation as an alert GlassDialog. Menus and the launcher set `--glass-tint` from the colour scheme, since the glass would otherwise take its tone from the element under it in the page. New primitives Toggle, RangeInput and ControlGroup, and `src/lib/toast.ts` (sonner everywhere but Glass, whose GlassToaster takes over while mounted), with guard tests in `controls.test.ts`.
*   **Skin** (`src/themes/glass/theme.css`): tokens for both schemes; plain window panels and menu bar, as the kit asks (glass on the controls, plain panels); traffic lights with hover glyphs and 28 px hit areas on coarse pointers; Finder-like list selection; System Settings-like Config.
*   **Elsewhere**: registry entry, pre-paint maps, swatch, a restart-notice kernel panic, NOTICE/README/AGENTS, and a wallpaper (first an original one, since replaced by Basic Apple Guy's macOS Golden Gate, `golden-gate.webp`).
*   **Performance** (`kit.tsx`): every kit glass layer leans its rim towards the cursor (`cursorLight`, default on), and that angle is a uniform the engine compares before drawing, so each mouse move re-rendered every glass on screen (37 views with six apps open: a WebGL pass and a canvas copy each, windows behind the front one included). The adapter wraps each view's `lens()` through the engine's public API (`getGlassEngine().add`) so controls inside windows keep a still rim; the Dock, menus, launcher and toasts keep the light. The canvas marker searches only added nodes. Production build, six apps: a window drag 651 → 194 ms of script with no frame over 20 ms (10 before), the pointer over windows 1032 → 341 ms, along the Dock 633 → 181 ms; opening an app and scrolling a window show no slow frames.
*   **One height per row**: tabs take the kit's small group track through `className` (32 px, like the buttons) and become a pop-up button when their row cannot hold them (Chance's eight tabs, Config's icon sizes on a phone; measured from the row, so they return when there is room); `Select`'s `compact` draws a toolbar dropdown as a 32 px pop-up button (`KitPopUp`) instead of the 48 px GlassSelect. Are.na's toolbar under Glass uses Segmented and the pop-up; Images, Web and Shelf use icons instead of text arrows; Media's playback row wraps on a phone.
*   **Share links** (`useWindowManager.ts`, `RouteInterpreter.tsx`, `routeWindowMatch.ts`): `addWindow` took its z-index at call time while `focusWindow` takes its own inside the state updater, so a link that focused restored windows and added a new one painted the new, active window under them (every theme). Both number inside the updater now. A link also reuses an open window of the same app whose props match what the link names (`findRouteWindow`, tested), so reloading a share link no longer piles up copies.
*   **A second pass at the look** (`theme.css`, `kit.tsx`): the menu bar is clear (white words on the wallpaper under a faint shade); toolbars take the title bar's grey with one hairline where the content begins; glass inside a window keeps the kit's glass at under half its light and shadow (the lens's own `strength` and `shadow`, set where `kit.tsx` already wraps each view's `lens()`), with a hairline edge and medium-weight labels, because at full strength a white button on a flat panel came out as a grey bevelled pillow; every menu, submenu, dropdown list and the launcher share one card (`MENU_CARD`: the kit's surface card at `tint` 0.76 and `blur` 24, charcoal rather than black in dark) with accent-filled highlighted rows; a desktop's Dock is a 64 px shelf with rounded-rectangle corners and 44 px icons (a phone keeps the kit's row); all three traffic-light glyphs show on group hover; windows open from 96.5% in 200 ms, and minimize/restore fly a plain pane to the Dock icon (the ghost frame carries `data-phase` and `data-direction` for themes that want to fade it); `corner-shape` gives continuous corners where the browser has them.
*   **After the second review** (`kit.tsx`, `theme.css`): each end of the clear menu bar reads the strip of wallpaper under its words (`readBarTone`; a remote wallpaper is asked for again with CORS, since the page's copy taints the canvas) and turns them dark over a pale picture (`data-bar-start`, `data-bar-end`); a menu hung from the bar no longer inherits the bar's text shadow. Dock tiles are sized from their count (`--dock-count`, `--dock-tile`: 56 px down to 30 on a desktop, 40 to 26 on a phone), so eighteen windows fit a 1024 px screen where the shelf ran off it. `useMenuCard` gives every menu, pop-up list and the launcher the same card (light is tinted to 0.88: at 0.76 white glass over the wallpaper came out periwinkle) with a hairline edge in light; chosen rows carry a leading check (`RowCheck`, the kit's trailing mark hidden); the launcher's chosen row is accent-filled; Clock's zone list is the compact pop-up button (the 48 px GlassSelect drew a second, clearer list), capped at 24 rem. A pressed button in a window keeps its size (the kit's `scale` is pinned) and, in dark, its label (the white flash is held back). A zoomed window keeps its corners and shadow; Ask AI's growing field starts at 32 px; dark dice keep a dark ink on their ivory face.
*   **The gate, after the performance review** (`kit.tsx`): a grid of images scrolled under the Dock still stalled (one frame in five over 33 ms, 100–216 ms hitches), since each picture of it cost 15–40 ms and came every 120 ms. A picture is now timed and the next spaced by eight times its cost; a dear one (over 12 ms) waits for a 150 ms pause in the changes, a second at most. A change outside the windows is remembered with its element (`outsideChangeNear`), so a menu opening under the bar no longer pictures the page behind the Dock; glass in a window is keyed by its place in the window, so a drag takes no pictures of it; a glass that only swells (the Dock under the pointer) is pictured every other frame at most; and glass over a playing video, an animated GIF or an app's canvas keeps picturing it (`liveMediaUnder`), which nothing else would report. Production build, scrolling Are.na under the Dock: frames over 50 ms 11 → 1–3, script 1241 → 420–630 ms, the same frame counts as scrolling it away from the Dock; the reviewer's staleness checks (drag under and away, wheel scroll, minimize, restore, close, dark, wallpaper, a menu over the ticking Clock) still read 0 difference.
*   **The gate, second pass** (`kit.tsx`, `ArenaFileView.tsx`): the reviewer's oracle had been reporting the smaller of two comparisons, which hid one-off stale pictures; with the first comparison it found a desktop icon flung from the Dock leaving its label in the glass until the drop (a change was placed by where its element is now, and by the next look the icon was far away). Each remembered change now also carries where its element was when a glass last asked, and a picture that was put off stays owed (`pending`). A picture the engine itself asks for (every image of a grid arriving does) no longer skips the pause for dear pictures; a glass that reshapes while its pictures are dear (the launcher's list growing over busy windows) is paced like a changed page; only the windows near a glass count as behind it; the live-media look drops GIFs (the browser draws the same frame into every picture, so following them cost pictures and changed nothing), is asked again after any page change, hears `play`/`pause`, and ignores media scrolled out of its window. Are.na's tiles ask for their images with CORS under Glass (falling back to a plain request), so the glass draws them as they are instead of downloading and decoding a copy of each. Scrolling Are.na under the Dock, production build: 30–35 frames over 20 ms and 0–1 over 50 against 42–44 and 0 away from the Dock, script 179–278 ms (1241 at the start of the round); at a quarter of the CPU's speed 5 frames over 50 ms where there were 6–19.
*   **Owner's pass (2026-12-15)**: the wallpaper is Basic Apple Guy's macOS Golden Gate (`golden-gate.webp`, 2880 px wide; the generated one is deleted; credited in About and NOTICE, the post states no licence). The Dock's first item is a pixel Launchpad rocket (`launchpad` in `pixel-icons.mjs`, imported by `kit.tsx` only). Traffic lights use colours sampled from macOS 27 screenshots: amber at rest, glyphs on group hover without a colour change, the pressed light brightens. Toolbars follow one rhythm (32 px controls, 8 px gaps, 12 px side inset); the kit buttons' 2 px margin is dropped inside rows, which had made button-to-button gaps wider than field-to-button ones, and Are.na's Go is a glass button. Are.na's list is inset with a rounded selection, times to the minute (`.arena-file-date-seconds` hidden) and no sideways scroll at the default width; tiles, covers, About's pictures, the guestbook form and post media are rounded, avatars round. Web's home page is leonwong.xyz.
*   **Checkbox and stepper**: a `checkbox` Toggle under Glass is a 16 px native box before its words (accent fill, white tick, grey in a background window) instead of the kit's 28 px glass Checkbox; Chance's card count is one ControlGroup capsule (fewer, count, more).
*   **Flicker with many windows (2026-12-15)**: with about twenty windows open, panes went blank and parts of windows flickered (Chance, with its 3D flips, worst). CDP's layer tree showed why: `corner-shape: superellipse` on `.window-surface` takes Chrome off its fast rounded-corner clip and gives every window two window-sized mask surfaces (ten windows: 408 MB of layers against 298 MB without; lok 232 MB), and each Dock item's hidden label kept a `backdrop-filter` layer. Windows are plain round rectangles again (panels without composited children keep the superellipse) and the label blurs only while shown: 169 drawing layers down to 130 at ten windows. Not verified by eye: headless Chrome does not reproduce the flicker.
*   **The gate, third pass** (`kit.tsx`): a window pulled briskly from under the Dock stayed in its glass (while held, and after a flick until something else changed there). A window leaving counted as the glass reshaping, pictured after 30 ms; but the kit's painter keeps the picture it has for 120 ms while its glass stays put, so it answered with the old one and the gate counted it as taken. A window arriving or leaving is now a change behind the glass, and the gate's pace is 130 ms, past the kit's own. The reviewer's hand-speed drags: 92 of 92 clean (12 of 60 stale before).
*   **Backdrop pictures only when the page changes** (`kit.tsx`, `gateBackdrop`): clear glass pictures the page behind it by walking the DOM (`dom-snapshot.ts`), and the engine, which cannot know when the page changes, lets each picture age out after 120 ms while it is awake; any mouse move wakes it (the cursor light). So the Dock pictured the whole desktop eight times a second for as long as the pointer moved anywhere: 17 ms each with six windows open, a dropped frame every time. The adapter wraps the lens's `refraction.paint` (keeping its arity, which the engine reads) and returns `false`, the painter's documented "same as last time", unless the glass moved or resized, the engine re-read colours (`refresh`), or the page behind that glass changed: a MutationObserver, scroll, input, image-load and animation-end events stamp changes per window or "outside every window", running animations are read once a frame, glass in a window listens only to its window, and glass on the desktop listens to the windows only while one lies within 64 px of it. Changes behind are pictured at the kit's own 120 ms pace; the picture's own DOM writes (the engine's colour probe) are dropped from the observer so a picture never asks for the next. A changed page also asks the glass over it to draw again (`nudgeBackdrops`), so the Dock follows a window scrolled under it by the wheel, where before it kept the old picture until the pointer moved. Dev build, six apps, pointer across the windows for 9 s: long tasks 6.6 s → 0, worst frame 251 → 35 ms; the Dock takes no picture at all while nothing behind it changes.
*   **Loading, empty and failed states** (every theme): Guestbook's embed script now adds its own status line and "Load more messages" button as bare elements; they stay in the page hidden (the script watches its button to page on scroll) and `GuestbookApp` draws their state with StateMessage, LoadFailure and RetroButton. A sweep of the other apps fixed the same class of fault in Fedi/Bsky (no "End of feed" under a loading or failed profile; a failed later page keeps the posts and offers a retry), Are.na (one failure with a retry instead of a banner over "this channel is empty"; "no matching blocks" for a filter; failed comments say so) and the window's Suspense fallback.
*   **Review**: reviewer agents went over each draft in ego-lite with the unslop and kubai-design-tips lenses; the last rounds judged against the kit's own layout rules and its "Before you finish" checklist.

### Session: 3.4.0 — one of everything (DRY pass) (2026-11-25)

Two audits found patterns written more than once, several of which had drifted into bugs. Each now has one home and, where it fits, a guard test that fails when a new copy appears.

*   **Saves** (`src/lib/debouncedWrite.ts`, `src/lib/storage.ts`, `delayedSaves.test.ts`): user settings, Recent apps and the window session use `createDebouncedWrite` with the `pagehide` flush, so a change right before a reload is kept (settings and Recent used to lose it). Recent schedules its save only after the stored list is merged. A spent unload copy is cleared once IndexedDB holds the same value, so it cannot win over newer saves after a back/forward-cache restore.
*   **Channel list** (`src/hooks/useUserChannels.ts`): one React Query query for lok's Are.na channels, warmed at boot and shared by the launcher, Images, Are.na and the system menu; background revalidation now reaches all of them.
*   **Worker** (`worker/http.ts`, `worker/proxy.ts`): one proxy helper behind the Fedi and NeoDB routes; one `{ error }` shape; upstream bodies and exception text are logged, never sent. Upstream 401/403/5xx become 502, 429 a 503 with `Retry-After`, 400/404 keep their status. Discovery URLs come from the request origin (no hard-coded domain) and one link list feeds the API and the site. The `<noscript>` content is inserted with a function replacement, so `$'` in a path no longer splices markup.
*   **Helpers** (`src/lib/id.ts`, `motion.ts`, `clipboard.ts`, `escapeHtml.ts`, `plural.ts`, `src/hooks/useResizeObserver.ts`, `sharedHelpers.test.ts`, `escapeHtml.test.ts`): ids (the route id could collide), the reduced-motion check, copy to clipboard (one wording; Links no longer throws), size observation, HTML escaping (Notepad escaped link addresses twice, breaking `&`).
*   **Menus and popups** (`src/hooks/useDismiss.ts`, `src/lib/overlayPlacement.ts`): one dismissal hook (Escape now closes the system menu, calendar and Are.na filter) and one placement helper. The launcher uses the menus' `data-highlighted`, so System inverts its icons; lists marked `data-follow-pointer` (launcher, Select) never show a hover and a keyboard highlight at once. Are.na's filter menu portals into the overlay root at the menu layer.
*   **Controls** (`src/components/ui/Segmented.tsx`, `ConfirmButton.tsx`): choice rows with radio roles and arrow keys (Config, Notepad, colour mode, Chance); click-twice buttons that disarm only on blur or Escape (Config, Ask AI, Notepad, and now Chance's history Clear and Calculator's tape Clear, via a `plain` text-link variant).
*   **Chrome**: Are.na uses the shared toolbar rows (it was 35 px in every classic skin) and every app footer uses `.app-footer-row` with `-note`/`-actions`; lok's Web and Images lose a doubled line under the toolbar. The CSS phone breakpoint is 767 px, matching `useIsMobile`, so 768 px (iPad portrait) is desktop everywhere.
*   **Stacking** (`--z-*` in `src/index.css`, `src/lib/windowZOrder.ts`, `zIndex.test.ts`): every page-level z-index is named with its old value; the icon drag ghost renders in the desktop container above the windows; window z-indexes are renumbered on restore instead of growing forever.
*   **Chance** (`history.ts`, `useLanding.ts`, `CoinView.tsx`, `chanceShared.test.ts`): one history cap and push, `ChanceHistory` renders the entries, one landing hook with timer cleanup, one coin view, one Ask AI line, one flip duration (`--chance-flip`).
*   **386** declares its Perfect DOS VGA 437 backup face (the same file 98 ships) instead of relying on 98 or TUI having loaded it.
*   **Investigated, not done**: font-size tokens to retire `classic.css`'s tier lists (about 15 classes missing from them), shared scrollbar and caption chrome for the classic skins, a shared base for 386 and TUI, a shared download module for the asset scripts.

### Session: 3.3.0 — Chance as eight tables, one tab strip for every app (2026-11-25)

*   **Chance redesign** (`src/apps/chance/ChanceTable.tsx`, `ChanceTabs.tsx`, `useChanceTables.ts`, `PlayingCards.tsx`): every tab is one table: an optional setup row, the things on it (edited in place: click a die or coin for its picker, the corner × removes it), the result, one primary button that Space also presses, and a history panel the footer's History button shows or hides (remembered). The panel and the table scroll separately; in a short window the table area scrolls rather than squeezing its parts. A square + beside the primary button adds a die or coin. The primary button disables itself mid-roll, so `ChanceTable` returns focus to the table when it comes back. `ChanceApp.tsx` is now the shell; tab state hooks live in `ChanceApp` so each table survives a tab switch.
*   **Motion**: playing cards are dealt from a deck beside the hand and tarot cards move from the deck while turning over, their reading typed out after (`deal.ts`); dice are thrown from the Roll button and tumble in CSS 3D (`dieThrow.ts`, `DieView.tsx`), the d6 a cube and the d4 a tetrahedron whose numbers are laid out per roll so it always lands rolled-number-up. Everything stops under reduced motion.
*   **Coins** (`scripts/coin-images.mjs`, `coins.ts`, `fitGrid.ts`, `useTableFit.ts`): ten NNC coins plus a Kangxi Tongbao (Murberget, public domain) whose square hole is cut out by flood-filling the slate backdrop from the centre. Faces are 480 px. Coins size to the table in both directions: `fitGrid` tries every row count and keeps the largest coin that fits 80% × 75% of the room (one coin at most 48% of the width); rows balance. History marks are black H and white T circles.
*   **New tables**, each with its own pure module and tests: **M8gic** (`m8gic.ts`; 20 answers of our own, laid out on the triangle's incircle, a test keeps each at ≥ 7.5 units; the name avoids the trademark), **I Ching** (`iching.ts`; three-coin method, King Wen lookup from trigrams, 64 hexagrams with meanings written for lok, Ask AI question), **Moon blocks** (`moonBlocks.ts`; each block flat or round at ½ independently, questions across throws under Simple / Usual / Serious rules, 陰筊 ends as no; per-block Web Animations; a celebration on a confirmed yes; history grouped by question), **Wheel** (`wheel.ts`; presets with saved edits under `app:chance-wheel`, winner picked first, angle lands inside its slice, tested for 2–16 options).
*   **Tab order**: Coin, Dice, Cards, Wheel, then M8gic, Moon blocks, I Ching, Tarot; Coin is the first-visit default; the default window is 780 px wide.
*   **TabStrip** (`src/components/ui/TabStrip.tsx`, `src/lib/tabRows.ts`): About, Links, Shelf and Chance share one tab strip with tab roles; wrapped rows rotate so the selected tab's row is at the bottom, like a Windows property sheet. `controls.test.ts` fails on a hand-built `.app-tab-bar`.
*   **Also in this release**: every dropdown draws its skin's own arrow with padding (the classic skins only styled Are.na's sort); lok dark dims behind dialogs with black instead of the light text colour; Are.na's list thumbnails stay square at any window width.

### Session: 3.2.1 — saves survive a reload, cache shows at once (2026-11-25)

*   **Saves on hide, close and unload** (`src/lib/debouncedWrite.ts`, `src/hooks/useStorage.ts`): debounced setting and view-state writes are flushed when the window hides, the component unmounts, or the page goes away, instead of being dropped with their pending timer. IndexedDB cannot finish a transaction during unload, so a `pagehide` flush also writes a synchronous copy to `localStorage`, which the next read moves into IndexedDB (`src/lib/storage.ts`).
*   **Window session** (`src/hooks/useWindowManager.ts`): the 500 ms session save keeps the session it is about to write and flushes it through the same unload-safe path, so a window moved or an app tab switched just before a reload is restored.
*   **Stale-while-revalidate** (`src/lib/cachedRequest.ts`, `src/App.tsx`): an expired entry is returned at once and refreshed in the background; `onCacheRevalidated` makes `App.tsx` invalidate the active queries so open windows update in place. `getCachedData` became `getCachedEntry`. Split out of `react-19-swr`; React 19 and idle freezing stay parked there.

### Session: 3.2.0 — tarot art, a real coin, a design pass over lok (2026-11-24)

*   **Tarot art** (`src/apps/chance/tarot*.ts`, `TarotCardView.tsx`, `scripts/tarot-cards.mjs`): the 78 cards and back of the 1909 Rider–Waite–Smith "Roses & Lilies" printing (Pamela Colman Smith, public domain; scans from Wikimedia Commons) as 600×1004 WebP files in `src/assets/tarot` (43–95 KB, 5.3 MB in all). The script downloads each original once (SHA-1 checked against Commons, Wayback fallback when Commons rate-limits scripts), crops every card to its printed frame on an even paper margin, and converts with `sharp` (now a devDependency). Only drawn cards load: the boot warm-up skips the deck. A card lies face down until its scan loads, then turns over (off under reduced motion); reversed cards are upside down; a failed image leaves a framed card with its name.
*   **Tarot reading**: a minor card's suit sphere (short field on the suit) sits with the suit above the name, the meaning stands alone below; in a wide three-card spread every line aligns across the cards with CSS subgrid. "Not sure what it means? Ask AI to read it" replaces the boxed prompt.
*   **Chance layout**: every tab puts its controls on top and the result centred beneath, sized with container query units up to a cap. The coin is a 1909 Lincoln cent from the Smithsonian's National Numismatic Collection (`scripts/coin-images.mjs`, `src/assets/coin`, both sides US-government public domain); the flip swaps faces when the coin is edge-on.
*   **Calculator** (`src/apps/calculator/`): one 4-column grid (the old 20-column grid put five keys over four), backspace in the display, three key tones, a device column at most 440 px wide with the tape beside it from 560 px, default height 540.
*   **Design pass over lok**: contrast failures, alignment slips and broken states fixed across the apps (About and Links headings used the accent, a background colour; Calculator keys were cut off with the tape open; Fedi custom emoji were raw shortcodes; Weather's terminal colours vanished on white and its Location line widened the window). Approved proposals: sentence-case labels, lok-coloured checkboxes and sliders, a stable setup dialog heading, Shelf's grid and cover marks, Weather's narrow format below 600 px, Console folding and greeting, Notepad inline code, one Ask AI disclosure marker.
*   **Text colour tokens** (`src/index.css`, `src/lib/textTokens.test.ts`): lok text has three roles, `--text-color`, a new `--text-secondary` and `--log-muted` (#666 in light, raised from #777; Tailwind's `text-muted-foreground` now has the same value). 29 hand-made `color-mix` fades and about 30 opacity-faded text rules use the tokens; opacity stays for disabled controls, icons and hints on rows that invert. The test fails on a new hand-made text fade or an `opacity-NN` class on text, and checks every lok text role at 4.5:1 on every surface. Other skins keep their designers' muted colours; their secondary colour derives from their own text colour.
*   **Themed controls** (`src/components/ui/Select.tsx`, `src/lib/controls.test.ts`): dropdowns keep a real `<select>` as the field but open a listbox drawn with the theme's menu classes; a `[data-highlighted]` state joins the menu hover rule in lok, the classic skins and System. lok draws its own select chevron, checkboxes and sliders.
*   **Window titles** (`useWindowManager`, `useApplicationLauncher`, `createApplicationElement`): a stable `updateWindowTitle` action and an injected `onTitleChange`; `ChannelExplorer` renames a deep-linked window from its slug to the channel's title through the cached details request.
*   **Clock** (`src/apps/clock/time.ts`): city spellings (St John's, Dumont d'Urville, N'Djamena, St Barthélemy), and saved labels that still match the old automatic spelling are respelled on load.

### Session: 3.1.10 — right-anchored icons, new buttons (2026-10-22)

*   **Free icon placement anchors to the top-right** (`src/lib/desktopIconLayout.ts`, `DesktopIcons.tsx`): the column flow starts at the layer's right edge, but dropped icons were stored as `{ x, y }` from the top-left, so resizing the viewport moved the flowing icons and left the placed ones behind. Positions are now stored as `{ right, y }` (`right` is the gap from the icon's right edge to the layer's; `anchorIconPoint`/`resolveIconPoint` convert against the measured layer). Older `{ x, y }` entries still normalize and are converted once the layer is first measured, so nothing jumps on upgrade.
*   **Links** (`src/apps/links/LinksApp.tsx`): synced with the button wall on l3on.site. Added Shuyu Pixelart, ENCOM一号机 and matling.fit to Cool Websites, IndieWeb and Webmention to Other; 鹅玉 links to eyu.at with its new button (the local `ro3or.gif` import is gone). The guestbook button stays on lok.computer's own guestbook (meadow.cafe), separate from l3on.site's.

### Session: 3.1.9 — from Pages to one Worker (2026-10-14)

*   **Cutover** (2026-10-19): Pages automatic deployments turned off, `main` merged and deployed with `bun run deploy`, the `lok.computer` custom domain moved from the Pages project to `lok-computer-worker` (a few minutes offline), the `lok.computer/api/*` zone route deleted, and Workers Builds connected to `main` (`bun run build`, `npx wrangler deploy`, `BUN_VERSION=1.4.3`). The Pages project stays, paused, as the rollback for a couple of weeks.
*   **One Worker with static assets** (`wrangler.toml`): `lok-computer-worker` now serves the built `dist/` through `[assets]` (binding `ASSETS`) as well as the API, following Cloudflare's Pages-to-Workers guide. Before, a Pages project served the site with one Pages function, and a zone route (`lok.computer/api/*`) sent the API to a separately, hand-deployed Worker. Workers Builds builds (`bun run build`, `BUN_VERSION` as before) and deploys both on every push to `main`; `bun run deploy` does it by hand and always builds first.
*   **Routing** (`wrangler.toml`): `run_worker_first = ["/", "/api", "/api/*"]` and `not_found_handling = "none"`. The asset layer answers every existing file before the Worker runs, applying `public/_headers`; the Worker runs for `/` (its shell needs the agent content), for the API, and for paths no file matches. The Pages function ran on every request but `/assets/*`; the Worker now runs only where it does something, so files are served without an invocation.
*   **The Pages function moved into the Worker** (`functions/[[path]].ts` → `worker/site.ts`, `agent-content.ts` and the tests beside it). `handleSiteRequest(request, assets)` replaces `onRequest(context)`: deep links fetch the shell as `/` from `ASSETS` (Pages' SPA fallback did this implicitly), set `text/html; charset=utf-8` (the Workers asset layer sends a bare `text/html`) and `Cache-Control: no-cache, no-store, must-revalidate` on every deep link (only `/` had it, from `_headers`; the others were `max-age=0, must-revalidate` without an ETag, so in effect the same). `STATIC_PATHS` is gone: files never reach the Worker. `worker.js` dispatches `/api` and `/api/*` to the API and everything else to `site.ts`.
*   **Headers** (`public/_headers`): a `/*` rule restores what Pages added to every file (`Access-Control-Allow-Origin: *`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`) and carries the discovery `Link` the function used to add (a test checks it equals `DISCOVERY_LINKS`); `/assets/*` detaches it. The `/` and `/index.html` rules are gone (the Worker owns the shell; `/index.html` now redirects to `/`), and `llms.txt` lost its own `Link`, which would have been joined onto the `/*` one. `_routes.json` is deleted: Workers would have published it as a file.
*   **Fixed on the way**: `/theme-previews/*.webp` were not in `STATIC_PATHS`, so the function answered 404 and the XP, 7 and CS 1.6 swatches had no picture. A missing `/assets/*` file got Pages' SPA fallback, the HTML shell with status 200 and the year-long immutable cache from `_headers`; it is now the Markdown 404. `/api` without a slash matched Pages' `/api/*` exclusion but not the zone route, so it got the shell; it now reaches the API index.
*   **Config**: rate limiters move from `[[unsafe.bindings]]` to `[[ratelimits]]` (same namespaces and limits); `workers_dev` and `preview_urls` are stated explicitly (both were on); `upload_source_maps` on. Workers Logs on (`[observability] enabled = true`): only Worker invocations are logged, and files never start the Worker.
*   **No search listing for the workers.dev copy**: the workers.dev address and every version preview URL serve the whole site, so `public/_headers` sends `X-Robots-Tag: noindex` on files for `https://:worker.:account.workers.dev/*` and `worker.js` adds it to every response it builds for a `*.workers.dev` host. lok.computer itself is unaffected (`<link rel="canonical">` already pointed there).
*   **Privacy** (`/privacy` in `worker/agent-content.ts`, `llms-full.txt`, `llms.txt`): a new Analytics section covers the self-hosted Umami (what it records, no cookies, no stored IP addresses) and its server, a VPS in Los Angeles, United States; the network section mentions the Workers request logs. Revised as of 2026-10-14.
*   **Document window** (`src/apps/document/DocumentApp.tsx`, catalog `Document`, icon `text`, not on the desktop): `/privacy`, `/contact`, `/developers` and `/docs` had no window, so a person saw an empty desktop and only agents could read them. Each now opens the Markdown the Worker serves (`renderMarkdown`), titled `privacy.md` and so on, with a toolbar note that the text is written for agents and a Copy button (checked against the served Markdown). The documents moved from `worker/agent-content.ts` to `src/config/documents.ts` so the app and the Worker share them; the Worker keeps the deep-link document and the `<noscript>` rendering. The paths live in `src/config/textDocuments.ts`: importing them from `documents.ts` put 12 kB of text in the entry bundle. `renderMarkdown` no longer leaves two blank lines after a section without links.

### Session: 3.1.8 — Palm on a desk, BeOS type, attention blink (2026-10-12)

*   **Attention blink** (`useWindowManager`, `DraggableWindow`): a single-instance launch that lands on a shaded window stamps `attention` on it (not persisted); the window drops `data-active` for three off phases under `data-attention`, so every theme's inactive title bar is the flash and the lok theme inverts its bar.
*   **Overlay root** (`src/lib/overlayRoot.ts`): menus, the calendar flyout, the launcher and context menus portal into `[data-overlay-root="contained"]` when the desktop sets it (the palm layout) and into the body otherwise; the Palm stylesheet gives `.desktop-root` `contain: layout paint` and `container-type: size`, so on a large screen the overlays open inside the phone frame and their `cq` units measure it. Context menus convert pointer coordinates into the root's space and clamp to its bounds.
*   **Submenus positioned fixed** (`MenuItems.tsx`): a nested list is placed against the overlay root from its item's rectangle (beside it, flipped to the left when there is no room, flush with the far edge over its parent when there is none on either side, bottom-aligned in a menu that rises from the taskbar). Inside the scrolling Applications list the absolute submenu used to be clipped, and the list scrolled sideways to show it. The Windows 7 start menu's `backdrop-filter` moved onto a `::before` layer: a filter makes its element the containing block for fixed descendants.
*   **Handheld confirmation** (`ThemePicker`): on a screen that frames Palm (`PALM_FRAME_QUERY` in `theme.ts`, the same query as the stylesheet) picking it opens a small `.system-dialog` (Escape or "Keep <theme>" cancels, "Switch to Palm" applies); on a phone it switches at once.
*   **Palm polish**: solid black scrollbar thumbs flush with the track's divider line, pixel arrow buttons, a vertical divider on vertical tracks and a horizontal one on horizontal tracks (one line used to serve both), placeholder text in the muted grey, `.config-segmented` buttons that keep 84px while there is room and shrink equally before the row overflows (Large was clipped), and the tab bar scrolls with the wheel through the new `useWheelScroll` hook that the taskbar now shares.
*   **BeOS fonts** (`src/themes/beos/fonts/`): "Swis721 BT Coverage" (regular, bold, italic, bold italic) and "ProFont Coverage", the variable fonts beos-css traced from the BeOS R5 screen fonts ((C) Be Inc., optical size 9–12). Each glyph is a COLRv0 stack whose full pixels follow the text colour and whose edge pixels are palette entries at falling opacity; `--be-light` recolours the edges for the Deskbar leaf and the desktop labels. Font smoothing off, like the 98 theme.
*   **Calendar flyout**: the analog clock is a button that opens the Clock app and closes the flyout.

### Session: 3.1.7 — shade in place (2026-10-12)

*   **Shade animation on the real frame** (`WindowTransitionProvider`): the ghost stood in for the window with its own simplified title bar (icon and title, generic height, no controls) while the real frame was hidden, which is fine for a box flying to the taskbar but visible as a swap when the box sits exactly on the window. Shade and unshade now tween the real surface's height with the Web Animations API, the content area pinned to its height and clipped so the app does not reflow, and on BeOS the tab width (with its `max-width` lifted for the duration, since the cap clamped the tween short of the full width). The state flips in the same task as the measurements, through `flushSync`: at the end of a shade, at the start of an unshade (the shaded geometry is measured by trialling the `is-shaded` class before committing). Minimize and restore keep the ghost.

### Session: 3.1.6 — shade animation, themed list headings, pips (2026-10-12)

*   **Shade animation** (`useWindowTransitions`, `WindowTransitionProvider`, `WindowContainer`): shading and unshading animate like minimize and restore (first through the ghost; 3.1.7 moves it onto the real frame). Reduced motion skips it like the others.
*   **BeOS shaded tab**: a shaded window's tab spans the full frame (`[data-shaded]` on the surface), so the tab can be dragged to either edge instead of stopping where the hidden body would.
*   **Stacking audit** (`useWindowManager`): `focusWindow` read stack membership from a snapshot taken before the pending update, so a focus queued right after `stackWindow` raised the old stack and could leave a third window between the two tabs; membership is now read inside the updater. Stacks dissolve whenever the active theme has no `tabStacking`, on theme change and on session restore. Minimized members keep membership and share group moves and resizes, so they come back aligned.
*   **List headings** (`classic.css`, each skin): the heading cell carries the theme's header tokens and a per-theme header height, and the sort button is a transparent full-bleed hit area, so the heading no longer looks like a small button inside a taller cell. Hover, active-sort and pressed states move to the cell. 7: white gradient with column separators; XP: flat with the 3px base; 98: raised bevel edge to edge; System: thin white band; TUI: blue bar, white text; Palm: bordered cells; BeOS: raised gray strip.
*   **Dice and cards** (`src/apps/chance/`): six-sided dice draw pips on a 3×3 grid, ivory with black spots and a red one and four; other dice keep their number. A Jokers checkbox adds a red and a black joker (toggling deals a fresh deck). The history wraps into rows that fill the empty space under the hand and scrolls vertically inside the window; readouts share the buttons' border colour.
*   **Typed answers** (`AskAiApp`): the planner's `answer` card runs the typing hook over its paragraphs (faster than the summary), cursor on the paragraph being typed, note and meta once the last character lands; restored runs show at once, and screen readers get the full text once.
*   **Submenus on phones** (`MenuItems`): a flyout flips from its item's edge and, when neither side fits, slides back over its parent until it does. A touch-opened submenu ignores the mouse-leave Android fires after a tap (iPhones keep the hover state, which hid the bug there).
*   **Taskbars** (`useScrollFade`, `Taskbar`, `PalmBar`): a scrolling task strip fades the edge its content runs past (left, right or both) in every theme and on the Palm tab bar; the start button keeps its size however many tasks crowd the strip (7's orb stays a 40×38 circle on a phone). Palm's buttons, tabs, tasks and close box are square.
*   **7 glass**: the sheen gradient used percentage stops, which put a hard highlight edge at 41% of the frame's height; invisible behind content on a tall window, it cut across the title bar of a 38px shaded frame. Pixel stops keep the gloss on the title bar at any height. The context-menu icon gutter line no longer applies to the launcher list.

### Session: 3.1.5 — BeOS tab stacking, planner answers, phone polish (2026-10-12)

Fixes from the first day on phones with 3.1.4.

*   **BeOS tab stacking** (`src/lib/windowStacks.ts`, `useWindowManager`, `DraggableWindow`): after Haiku's Stack & Tile. A window carries an optional `stack` id and a `stackedAt` join time; `stackWindow(id, target)` copies the target's bounds and joins, `unstackWindow` leaves (a stack of one dissolves), `updateStackBounds` moves or resizes every member, and `focusWindow` raises the whole stack with the focused window on top. `DraggableWindow`, only under a theme with `tabStacking` (BeOS), hit-tests the pointer against the other windows' tabs while dragging (`elementsFromPoint`; the target lights up), stacks on drop, drags the stack along through inline transforms on the siblings until the drop commits, and detaches on Shift-drag or the window menu's "Detach from stack". Each stacked tab reports its width through a tiny external store and sits after the widths of the tabs before it (`useStackTabOffset`); tabs cap at `(100% - 24px) / N`. The BeOS stylesheet makes the frame and surface `pointer-events: none` with the tab, body and resize handles `auto`, so presses beside a tab reach the tabs of the windows under it; the setup dialog reuses the surface classes, so the rule is scoped to `.draggable-window`. Membership persists with the session.
*   **Planner answers** (`jev.js`, `worker.js`, `src/apps/ask-ai/`): a fourth planner outcome, `answer`, with `text` (plain prose, blank-line paragraphs, up to 4000 characters) and a `note` on why Jev did not judge it; the prompt asks for it wherever it used to refuse (writing, explaining, interpreting, arithmetic), and `refuse` is kept for empty or disallowed questions. `normalizePlannerReply` tells it from a plan by `text` being a string (a plan's `answer` is its primary question). The app renders it as an "Answer · Planner" card with the planner meta; the OpenAPI document gains `JevDirectAnswer`.
*   **Focus rings** (`src/lib/inputModality.ts`): browsers match `:focus-visible` on text fields even after a click, so every theme drew its ring over a field the person had just tapped. The root now carries `data-input="keyboard" | "pointer"` (Tab and the arrow keys set keyboard, any pointer press sets pointer), and a base rule with two `:not(#_)` hides field rings outside keyboard mode in every skin.
*   **Field heights**: in classic skins a field beside buttons (toolbar and footer rows, joined controls) takes `--c-control-height` instead of the shorter field height (98 and XP fields were 2px short of their buttons), and the Ask AI composer is exactly one control tall on one line (`line-height: control − 2px`, no vertical padding, outranking the skin padding) and grows from there.
*   **Phones**: `viewport-fit=cover` with `--safe-top`/`--safe-bottom` tokens; the lok top bar, the classic menu bar (`border-top` in the inset, so the bar's background paints under the status bar), the classic taskbar (`border-bottom`), the Palm bar and tab bar, and the popups anchored to them all account for the insets; the classic layout pads the desktop root instead. `themeColor` is now the colour at the top of the page (Palm black, BeOS the Deskbar gray) so the status bar blends into the bar. Palm's fixed 84×72 icon cell is gone; the size tokens apply, so large icons keep their labels.
*   **Chance cards**: ivory face, black or red ink (`#c8102e`) in every theme instead of the error token (black on Palm); draws accumulate, the latest large and earlier ones in a horizontal strip of small cards, with Clear (keeps the deck) and Shuffle (fresh deck).
*   **Cold boot**: a fresh install (an installed app has its own storage) downloaded all 2 MB of chunks and images before the desktop showed. The boot now waits at most 6 s for modules and 4 s for assets, marks them "loading in the background", and the warm-up finishes behind the desktop, where the service worker still keeps it.

### Session: 3.1.4 — service worker, Palm layout (2026-10-11)

Last of the four 3.1 releases.

*   **Service worker** (`src/sw/service-worker.js`, built into `/sw.js` by the `lok-service-worker` plugin in `vite.config.ts`): the plugin fills in the version, the shell to precache (`/`, the entry chunk and its stylesheet, the manifest and icons) and the list of every hashed asset of the build. Navigations are network-first with the cached shell as the offline fallback; `/assets/*` is cache-first (hashed and immutable; a new worker prunes files its build no longer ships); `/api/*`, `/system-version.json` and `/sw.js` are never cached, so the update monitor sees the real version and `rebootSystem` (which already unregistered workers and cleared caches) always starts clean. The boot screen's warm-up of every app chunk and local asset now fills the cache, so one visit makes the whole desktop available offline; `src/lib/serviceWorker.ts` registers it in production only. The Pages function lists `/sw.js` as a static path and `_headers` marks it `no-store`. Checked in headless Chromium against `vite preview`: registered, shell and assets cached, the desktop booted offline and Calculator opened from the cache.
*   **PWA**: the manifest gains `id`, `start_url`, `scope`, a description, `any` and `maskable` icons; `index.html` gets the `apple-mobile-web-app-capable` and status-bar metas so iOS opens the home-screen app full-screen.
*   **Palm theme and layout** (`src/themes/palm/theme.css`, `src/core/PalmBar.tsx`): `DesktopLayout` gains `palm`. One window at a time: `DraggableWindow` sizes every window to the screen and disables dragging and resizing when the layout is palm (the same path as maximize), inactive windows are hidden by CSS, only Close stays on the title strip. `PalmBar` (top) carries the system menu, the window on screen, search and the clock; `PalmTabBar` (bottom) has Home (every window steps aside, revealing the app grid) and one tab per open window, with the taskbar ids so minimize animations still land. The desktop icons flow as a grid and ignore free placement. On a screen at least 600×600 the `.desktop-root` sits in a 392×760 frame with a bezel on a dark page. One-bit Palm OS chrome on the grey-green LCD, black title strips, rounded buttons, the 98 theme's pixel sans. The theme swatch, `index.html`'s pre-paint maps, `THEME_IDS`, and the kernel panic map (the Fatal Exception dialog) include it; a skin without an upstream project needs no credit.

### Session: 3.1.3 — BeOS, themed kernel panics, real POST, BIOS setup (2026-10-11)

Third of the four 3.1 releases.

*   **BeOS theme** (`src/themes/beos/theme.css`, lok layout + classic chrome): palette and geometry from beos-css (beta.mtechnic.me, "BeOS R5, rebuilt in CSS" by mtechnic; credited in Config and About, which now cope with a credit that states no license). The signature window tab is real: the title bar is `align-self: flex-start` with its own frame and bevel, the surface is transparent, and the content area carries the #606060 frame, so the tab alone is the drag handle, as on BeOS; the close box sits left and the zoom boxes right as yellow bevelled squares (the lucide glyphs show inside them). The lok top bar becomes the Deskbar with the blue "lok" leaf as the system menu. The theme swatch draws the tab; `index.html`'s pre-paint maps and `THEME_IDS` list it.
*   **Kernel panics per theme** (`src/components/system/KernelPanic.tsx`): `rm -rf /` still boots into `kernel-panic` mode, but the screen now follows the theme: the Linux panic for lok, the 98 fatal-exception and XP/7 stop-error blue screens (any key), the System bomb dialog, the Amiga Guru Meditation for TUI, DOS's "Abort, Retry, Fail?" for 386, a VGUI Host_Error for CS 1.6, and BeOS's Kernel Debugging Land. Every restart, retry, OK, continue or key press opens the same song; that is the joke, kept in every theme. Own stylesheet, own palettes; the boot tokens are not involved.
*   **Real POST numbers**: the boot log reads the resource timing buffer after warming (`transferSize`, or `encodedBodySize` for cached responses): "N app modules cached (M files, X KB of script)", "N local assets cached, X KB"; the Are.na stage times `getUserChannels` and adds the cache hit rate from the usage counters; a new storage stage reports `navigator.storage.estimate()` and, where the browser offers it, the JS heap; the session stage counts the restored windows.
*   **BIOS setup** (`src/components/system/BiosSetup.tsx`): DEL or F2 during the boot screen (or the DEL button in the prompt, for touch) opens a blue setup utility over the same stores as Config: theme (cycles and loads the stylesheet), color mode, wallpaper presets (`src/config/wallpapers.ts`, shared with Config), CRT and its four intensities, Oneko, icon size, icon visibility, snapping, title-bar double-click, verbose logging. Arrow keys move and change, Enter/Space toggle, F9 loads defaults, F10 saves and exits, Esc restores the snapshot taken when the screen opened. The desktop waits for the screen to close.

### Session: 3.1.2 — Notepad, Clock, Calculator, Chance (2026-10-11)

Second of the four 3.1 releases. Four apps join the desktop, each code-split like the others (`src/apps/<name>/`, lazy loader in `lazyApps.tsx`, catalog entry, route, pixel icon), with their pure logic in tested modules.

*   **Notepad** (`src/apps/notepad/`): entries with a title, a body and a format (plain text, Markdown, rich text), saved in IndexedDB as you type (`app:notepad`, debounced). Sidebar of notes newest first; a title input, a format switch, Markdown preview (side by side above 720 px of window width, stacked below), download as `.txt`/`.md`/`.html`, delete with a confirm press, Ctrl/Cmd+S toast and Ctrl/Cmd+N. `markdown.ts` is a small renderer (headings, soft line breaks, emphasis, strikethrough, code spans and fences, links limited to http/https/mailto, quotes, lists, rules; text is escaped before markup is added; tested). Rich text is a `contentEditable` with `execCommand` buttons; `richText.ts` whitelists tags and strips attributes on every input and paste, and converts between HTML and text when the format changes. The editor is uncontrolled: its HTML is set when a note opens, never on keystrokes, so the caret never jumps.
*   **Clock** (`src/apps/clock/`): Swatch Internet time (`@867.47`, from `src/lib/internetTime.ts`, which the calendar flyout now shares; integer milliseconds so the boundaries are exact), the local zone as the first row, and a world clock defaulting to Hong Kong, Tokyo, Hà Nội, Los Angeles, New York, London and Kyiv (`Europe/Kiev` fallback). Rows show the delta from local and "tomorrow"/"yesterday". Zones are added from `Intl.supportedValuesOf('timeZone')` grouped by area, removed per row (focus moves to the neighbour), and reset; persisted as `app:clock`, max 24. One 500 ms interval drives the app. `time.ts` (offsets through Intl parts, DST-correct, formatting, normalisation) is tested.
*   **Calculator** (`src/apps/calculator/`): a desk calculator. `evaluate.ts` parses `+ − × ÷`, parentheses, unary minus and postfix `%`, rounds to 12 significant digits and reports division by zero and malformed input as errors (tested). Keyboard entry, repeat-equals, a tape of the last 20 calculations that recalls a result (`app:calculator`), copy with a toast.
*   **Chance** (`src/apps/chance/`): Dice (one to twelve dice of d4–d100, a short shake before the result), Coin (with a history and counts), Cards (draw up to twelve from a shuffled 52-card deck, shuffle to start over) and Tarot (one card or a past/present/future spread from the 78-card deck in `tarot.ts`, upright or reversed, with keyword meanings). "Don't know what this means? Ask AI" hands the reading to Ask AI, which gained an `ask` launch prop: a question with an id is asked once, after the saved runs have loaded, and then dropped from the window props so a restored session does not ask it again. `random.ts` (seedable rng, dice, coin, deck, draws, the Ask AI question, state normalisation) is tested. The footer says what the randomness is: the browser's pseudo-random generator, fine for games, never for keys.
*   Three pixel icons (clock, calculator, dice) drawn in `scripts/pixel-icons.mjs`; Notepad reuses the note icon. Routes `/notepad`, `/clock`, `/calculator`, `/chance?tab=`; the Pages function's known UI paths include them so deep links reach the desktop.

### Session: 3.1.1 — desktop: snapping, shade, launcher, menus, icon layout (2026-10-11)

First of four 3.1 releases from the roadmap (desktop → apps → fun → platform).

*   **Window snapping** (`src/lib/windowSnap.ts`, tested): holding Alt (Option) while dragging previews a half or quarter by where the pointer is (outer thirds pick quarters); without the modifier, the pointer reaching the desktop's left or right edge previews a half, and the corners quarters, because KDE and XFCE grab Alt+drag before the browser sees it. `DraggableWindow` draws `.window-snap-preview` in the window layer and applies the rectangle through the new `updateWindowBounds` action (one state update instead of a position and a size).
*   **Window shade**: `DesktopWindow.shaded` (persisted) rolls a window up to its title bar. The Rnd gets `height: 'auto'` and `minHeight: 0`, the content area is `display: none` so the app stays mounted (media keeps playing), and resizing is off. Maximize and Restore clear it. The window menu has a checked "Shade" entry; Config › Desktop › Windows picks what a title-bar double-click does (maximize by default, or shade). The first maximizing double-click shows a one-time toast whose "Config" button opens Config on that setting (`initialCategory` + `focusSetting` launch props; a running Config receives them through `deliverProps`, switches tab, scrolls with `scrollIntoViewWithin` and outlines the section for 1.8 s). The Config tab is in the share link (`/config?tab=desktop`).
*   **Keyboard launcher** (`src/components/launcher/KeyboardLauncher.tsx`): Cmd/Ctrl+K, the magnifier beside the clock (top bar and classic tray), the system menu and the desktop menu open a Spotlight-like panel. It searches applications, lok's Are.na channels (as folders, from the list the boot screen caches) and two system commands with `src/lib/fuzzyMatch.ts` (subsequence match, prefix and word-start bonuses, tested); an empty query shows Recent and Applications. Arrow keys, Enter, Escape; the panel is themed through `menu-surface` and `menu-item-button`.
*   **Recent** (`src/lib/recentApps.ts`, tested): `useApplicationLauncher` records every open (type, title, icon, and only the identifying props: channel slug, block id, URL, gallery), deduplicated per window identity, eight entries, persisted in IndexedDB through a `useSyncExternalStore` store. The system menu's Recent submenu and the launcher's empty state read it.
*   **System menu**: Applications (Are.na channels and Links still nested) ▸, Recent ▸, Search… ⌘K, About lok.computer, Config…, Check for updates, Restart. Same structure in the lok top bar and the classic start menu.
*   **One menu model** (`src/components/menu/menuModel.ts`, rendered by `MenuItems.tsx`): the system menu and every context menu share `MenuEntry` (label, icon, shortcut hint, `checked` for toggles and radio choices, disabled, dividers, submenus). Submenus flip to the left when they would leave the viewport; a tap opens them on touch; the icon slot is reserved whenever a sibling has an icon or a check, so labels line up. `ContextMenu` is portaled so a menu opened inside a window is never clipped by it.
*   **Right-click menus**: the desktop (View ▸ icon size S/M/L, Snap to grid, Show desktop icons; Tidy up; Search…; Change wallpaper…; Desktop settings…; About), desktop icons (Open, Copy link), window title bars (the same menu as the title-bar icon: Minimize, Maximize/Restore, Shade, Share Window, Close; `src/components/window/windowMenu.ts`) and taskbar buttons. Right-clicks inside an app keep the browser's own menu. A touch long-press on an icon already rearranges, so it only suppresses the browser menu.
*   **Desktop icons** (`src/lib/desktopIconLayout.ts`, tested): three sizes through CSS variables on `.desktop-container[data-icon-size]`; large icons render pixelated like the art intends. "Show desktop icons" hides the layer. With "Snap to grid" off, icons sit at per-icon coordinates (`desktop:icon-positions`); icons without one take the slot the CSS column flow would give them (the same geometry in JS), so switching modes moves nothing, and a drop clamps to the desktop. Tidy up (desktop menu, Config) restores the catalog order and clears positions; it replaces "Reset icon layout" in Config › System. The layer now spans the desktop with `pointer-events: none`, only the icons take the pointer.
*   **Config › Desktop** is a new category (Windows, Desktop icons); `ChoiceSetting` draws exclusive choices as joined buttons.
*   **Images**: pressing Next changed the counter while the previous picture stayed on screen until the next one decoded (the `<img>` was reused, and its measured size kept the old value). The picture now leaves the stage as soon as the source changes, "Loading image…" shows until the preload resolves, a cached neighbour measures synchronously so there is no loading frame, and the element is keyed by URL. The Are.na detail panel had the same shape; `DetailImage` keys the picture by address and shows the placeholder until `onload`.
*   **Reduced motion**: the CRT flicker animation is off under `prefers-reduced-motion`; the still effects (scanlines, curvature, RGB offset) stay. Windows, boot, Oneko, the Media Player and Ask AI already respected it.
*   `WindowSettings` and `DesktopSettings` join `useUserSettings` with exported defaults; `maximizeWindow`/`restoreWindow` clear the shade; `WindowContainer` owns the double-click policy and passes a stable handler so memoized windows do not re-render on setting changes.

### Session: 3.0.7 — code review pass: fixes, dead code, bundle (2026-10-10)

*   `bun run typecheck` (tsc over `src`, with `@types/bun` for the colocated tests) joins lint, test, and build. The Vite build never type-checked, so several real errors had accumulated: the catalog's `defineApplications` generic erased `showOnDesktop`/`defaultProps` from the union, the Are.na view-state normaliser rejected its own legacy input, a dead comparison in the detail panel, `replaceAll` under an ES2020 lib. `noUnusedLocals` is on; the unused imports and state it found are gone.
*   The top bar and taskbar clock showed the UTC date (`toISOString`) beside the local time, so the date was wrong for part of every evening outside UTC. It is formatted from local components now.
*   Three apps still called `scrollIntoView` (Console with `smooth`, which is the exact bug the Console titlebar entry below describes; the channel explorer; the Media Player track list) and Console focused its prompt with a bare `focus()` plus `autoFocus`. All go through `scrollIntoViewWithin` and `focus({ preventScroll: true })`. The rule is now in AGENTS.md and the app checklist.
*   `react-router-dom` is gone. It was only read once by `RouteInterpreter`, which now reads `window.location` and resets with `history.replaceState`. `@radix-ui/react-tooltip` (a `TooltipProvider` that wrapped nothing), `class-variance-authority`, `@radix-ui/react-slot`, `tailwindcss-animate`, and `@tailwindcss/typography` were unused and are removed; `tailwind.config.ts` lost the shadcn leftovers (sidebar/card tokens, accordion keyframes, container, retro colours).
*   Dead code removed: `pages/NotFound.tsx` (never routed; the Pages function answers 404s), `ui/PopupDialog.tsx`, `ui/tooltip.tsx`, the `components/WindowManager.tsx` barrel, `ArenaWindowLayout`, `useStorageInit`/`useUsageStats`, `USE_STATIC_CHANNELS`, unused window constants, and CSS for `.arena-detail-header`, `.arena-address-label`, `.oobe-choice`, `.thin-scrollbar`, `.window-content`, `.focus\:ring-accent`.
*   Bundle: raster assets are no longer inlined as base64 (83 KB of the entry chunk was icon and 88×31 button data, re-downloaded with every release); they ship as hashed files that the boot screen warms, which is what the "loading local assets" stage was always meant to do. The Noto Emoji `@import` moved from the entry stylesheet to `shelf.css`, so it no longer blocks first paint for a font only the Shelf uses. Entry JS went from 525 KB (194 KB gzip) to 376 KB (118 KB gzip); entry CSS from 101 KB (19 KB gzip) to 85 KB (17 KB gzip).
*   Window manager: the live window type is `DesktopWindow` (it was `Window`, shadowing the global in every `windows.map((window) => …)`), `lastZIndex` state and the redundant `isInitialLoad` ref are gone (the z-index ref is the single source), `WindowContainer` no longer threads `onResizeStop` through props, and the context menu clamps itself inside the viewport (the code claimed to but copied the position unchanged).
*   Smaller fixes: `useUserSettings` debounces its IndexedDB write (CRT and speed sliders wrote on every pointer move), `useIsMobile` is a `useSyncExternalStore` (no undefined first render), the Calendar flyout reads the ticking date from the clock instead of running a second interval, the app menu's marquee keyframes live in `index.css` instead of an inline `<style>`, Console forwards captured logs at their own level (errors were relayed as `console.log`), Shelf validates its persisted tab/page, Guestbook reads its URLs from `APP_CONFIG`, the Web app dropped a navigation-tracking script that could only ever run same-origin and a wildcard `postMessage` listener, Config reads connectivity reactively, `BlockViewer` deep links get an icon, and the Worker URL-encodes the username, account id, and paging values it forwards.
*   The noscript copy, agent instructions, `llms-full.txt`, developer page, and a `jev.js` comment still described an "AI chat" endpoint removed in 3.0.5; they describe Ask AI only.
*   Window menu: the placeholder "About" item is gone, and "Share Window" confirms with a toast (or says it could not copy). The link is built on the current origin, so a dev link stays on dev, and it carries the window as shown: apps report their view through `onPropsChange`, and the Web app now reports the page it is on (session restore reopens it too). The channel explorer adds `?user=` for channels that are not lok's. `src/config/routes.test.ts` round-trips every route's share path back through `matchRoute`/`extractProps`.
*   `APP_CONFIG.ARENA_USERNAME` is the one place the Are.na account name lives; routes, the catalog default, the channel browser and explorer, block links, and the boot warm-up read it (each carried its own `'lok'`).
*   The Fedi and NeoDB proxies are rate limited per client IP through a second binding, `PROXY_RATE_LIMITER` (60 requests per minute, checked before configuration), answering 429 `{ error }` like Ask AI. OpenAPI and `docs/worker-api.md` list it; `worker.test.ts` covers it.
*   `strict` is on in `tsconfig.app.json` (it was off, with `noImplicitAny: false` on top); two spots needed a guard.
*   Window controls: react-rnd's `cancel` excludes the three controls and the title-bar icon button from the drag handle (`WINDOW_DRAG_CANCEL`). react-draggable calls `preventDefault` on `touchstart` inside the handle, which cancels the tap's click; the 2025 fix answered that with `onTouchEnd` beside `onClick` on the controls, but the icon button never got one, so the window menu could not be opened by touch, and every click on a control ran through `onDragStart`/`onDragStop` (an `is-interacting` flash and a position write). The buttons now get an ordinary click on every input, and `handleMouseDownFocus` focuses the window for presses on them (the title bar itself still focuses through `onDragStart`).
*   Images suggests the channels lok marks with `🜳` in the title, read from the live channel list (`getUserChannels`, cached at boot) instead of a hand-kept slug list; `FEATURED_CHANNELS` seeds the buttons until the list arrives and stands in offline. `IMAGE_CHANNEL_MARK`, `isImageChannel`, and `imageChannelLabel` live in `src/config/channels.ts`, with tests in `channels.test.ts`.
*   Mobile: the setup screen was sized with `100vh`, which on phones is the viewport with the browser toolbar collapsed, so its Back/Continue footer sat behind the toolbar, and with the body `overflow: clip` nothing could scroll it into view: the first run could not be completed on a phone. The dialog now takes its height from the overlay (fixed, `inset: 0`, which ends above the toolbar), its minimum height yields on short screens so the content scrolls instead, and the footer never shrinks. The desktop root is `h-dvh` for the same reason (the classic taskbar sat behind the toolbar), the app submenu caps at `100dvh`, and the Media Player's `:fullscreen` sizing rule is gone (the UA stylesheet forces 100% there with `!important`). `src/lib/viewportUnits.test.ts` fails on any new `100vh`/`h-screen`.
*   Deploy note: Cloudflare Pages installs with `bun install --frozen-lockfile` under bun 1.2.15, and the first 3.0.7 build failed with `Outdated lockfile version: failed to parse lockfile` because `bun.lockb` had been regenerated with bun 1.4.3 (the 3.0.5 entry had already said the lockfile must come from 1.2.15). It is regenerated with the 1.2.15 release again, and CLAUDE.md now carries the rule. The Worker deployed first (`bunx wrangler deploy`), and both rate limiters were checked in production: the binding counts per Cloudflare machine and syncs asynchronously, so scattered connections never trip it, but 90 requests on one kept-alive connection got their first 429 at request 62.

### Session: 3.0.6 — rearrangeable icons, changelog, analytics (2026-10-10)

*   Desktop icons can be dragged into any order (mouse: move 4 px; touch: hold 300 ms). The order is a list of application types in IndexedDB (`desktop:icon-order`), normalised against the catalog so new apps append and removed apps drop out. Config › System has "Reset icon layout".
*   About › About this ends with a collapsed Changelog (`src/apps/about/changelog.ts`, newest first, with dates); the running version is highlighted. The "made with" line now lists the Claude 4.8/5.0/5.5, Fable 5/5.1 and DeepSeek V4/V4.1 Flash models.
*   Self-hosted Umami tag in `index.html` with automatic pageviews off; `src/lib/analytics.ts` reports one pageview per visit (the arrival URL, before it resets to `/`) and `open-app` / `theme` events. Blocked or missing tracker is a no-op.

### Session: 3.0.5 — Worker trimmed to what the desktop uses (2026-10-09)

*   Removed `/api/chat` and `/api/bsky/feed` from the Worker, OpenAPI, and docs. The Bsky app has read the public Bluesky API directly for a while, and Ask AI replaced the chat proxy. `@atproto/api` is no longer a dependency, which shrinks the Worker bundle.
*   The planner no longer falls back to `AI_MODEL`: `JEV_PLANNER_MODEL` is required (503 when unset). `AI_MODEL`, `AI_TEMPERATURE`, `AI_SYSTEM_INSTRUCTION`, `BSKY_HANDLE`, and `BSKY_APP_PASSWORD` can be deleted from the Worker.

### Session: 3.0.4 — grid tracks, System buttons and code size (2026-10-09)

*   Are.na grids use `auto-fill` instead of `auto-fit`, so a single filtered result keeps its S/M/L card size instead of stretching across the row.
*   Classic-skin toolbar buttons centre their labels as flex items; with System's 4px border-image edges the fixed 22px line box used to hang out of the 14px content box, pushing the text to the bottom.
*   System renders the Console, Weather, `pre`, `code`, `kbd`, and `samp` in Monaco at 12px (its classic 9pt) rather than the 16px UI grid.

### Session: 3.0.3 — media holds, wallpaper layer, Ask AI trims, offline mode (2026-10-09)

*   Media: a clip opened from Are.na, a feed, the Console, or a shared link plays once and stops (`once` on the request, `holdId` in player state) instead of running on into the queue; videos of 15 s or less loop like a GIF. The LCD shows ONCE or LOOP.
*   Wallpapers are an `<img decoding="sync">` layer on the desktop rather than a `background-image`, so a window drag never re-rasterises the picture and returning to the tab never flashes the stand-in gradient. Dragged windows composite on their own layer (`will-change: transform`).
*   Ask AI: the intro text is gone; the empty state is just starter questions that fit the site. The toolbar's JEV badge became a `?` button with a short note on how the machine works, and the composer says "Robots make mistakes. Take the answer as a joke."
*   Fixed the desktop shifting when Ask AI submitted a question: `scrollIntoView` scrolled the window layer (an `overflow: hidden` box still scrolls programmatically), moving every window 10 px until the answer scrolled it back. App code now scrolls only the nearest scroller (`scrollIntoViewWithin`) and focuses with `preventScroll`; the body, desktop, and window layer are `overflow: clip`, which cannot scroll at all.
*   Ask AI toolbar reads `? · Robots make mistakes. Take the answer as a joke. · Clear`; the composer placeholder is "Type your question here…".
*   Offline mode: `cachedRequest` serves an expired copy when offline or when the network fails (entries are kept for 7 days past their TTL); React Query runs loaders offline-first and does not retry offline; feeds, Weather, and Shelf show a calm "Offline" state instead of red errors; an OFFLINE readout sits beside the clock; the update check and skeleton animations rest; an app whose chunk did not download shows a retry instead of a blank window, and a crash inside one window no longer unmounts the desktop.

### Session: 3.0.2 — fixes: wallpapers, scrollbars, taskbar, boot type, planner (2026-10-08)

*   XP and 7 now actually paint Bliss and Harmony on the desktop (the stylesheets still used the gradient stand-ins); desktop pictures position through `--desktop-pattern-position` and `--desktop-pattern-repeat`.
*   Fixed the Ask AI double scrollbar: screen-reader-only text anchored to the window body and made it overflow. `WindowLayout` content areas are now positioned, which fixes it for every app.
*   The taskbar scrolls again instead of squeezing buttons into ellipses, and keeps the active window's button in view.
*   Boot, reboot, and kernel panic screens keep one monospace face at fixed sizes in every theme.
*   Ask AI plans with `gpt-6-luna`. The planner writes in the question's language, adds `as_of` for questions about the present (with a server-side backstop), and adds sharper supporting questions. Option names keep their casing, state references render as field chips, and Jev gateway errors are retried.
*   About, Bsky, and Fedi icons were remade from the favicon and the official Bluesky and GoToSocial artwork.

### Session: 3.0.1 — four more themes, pixel icons, question-first Ask AI (2026-10-08)

*   Added the System (system.css), TUI (TuiCss), 386 (BOOTSTRA.386), and CS 1.6 (cs16.css) themes. `data-chrome` now selects the classic component layer independently of `data-layout`, so System, TUI, and 386 keep a top menu bar with classic windows and controls. Bitmap-font skins render UI text at their native 16px, and their caption buttons, checkboxes, and scroll arrows are pixel-exact SVGs (the DOS ones rendered from the VGA font).
*   Authentic default desktops: Bliss for XP (from the 600 dpi scan, cropped to the XP framing), Harmony for 7, the 50% gray pattern for System, `░` cells for TUI, and the CS 1.6 menu art. Wallpapers are decoded before a theme switch so they never pop in.
*   Toasts use each theme's typeface and window frame.
*   Every app icon was redrawn as pixel art from `scripts/pixel-icons.mjs`.
*   Ask AI is question-first: the planner picks the question type, asks for missing material, or refuses, and the answer view shows the best answer with certainty, notes, and Jev's raw request and response. Fixed the double scrollbar after a theme switch.
*   About credits every theme library, font, and wallpaper; Config shows each library's license.

### Session: Themes, Media player, and Ask AI on Jev (2026-10-08)

*   Replaced `next-themes` with an in-house theme engine (`src/lib/theme.ts`, `src/hooks/useTheme.tsx`). The preference is applied before first paint, classic themes load lazily, and `?theme=98` on any URL shares a theme.
*   Added the classic desktop layout: start button, task list, and tray clock in the taskbar for 98, XP, and 7.
*   Added the Media app (`src/apps/media/`) with a public-domain and Creative Commons starter library. The Console's `play <url>` command sends a URL to it.
*   Rebuilt Ask AI (`src/apps/ask-ai/`, `jev.js`, `/api/jev/plan`, `/api/jev`). Both endpoints are rate limited per client IP through the `JEV_RATE_LIMITER` binding.

### Session: Bsky Posts App - Date Formatting & Image Viewer (Current Date - Please fill in)

**Objective:** Finalize date/time display for posts and implement image viewing functionality for the Bsky Posts app.

**Implementation Details:**

1.  **Date/Time Formatting:**
    *   Verified that the existing helper functions (`formatDateToISO` and `formatTimeTo24H`) in `src/apps/bsky/BskyPostsApp.tsx` correctly format the post creation date as "YYYY-MM-DD HH:MM" (24-hour format), matching the style used in `TopBar.tsx`. No changes were needed.

2.  **Image Viewer Functionality:**
    *   **`ImageViewerApp.tsx` Creation:**
        *   Created a new component `src/apps/imageviewer/ImageViewerApp.tsx`.
        *   This component accepts `imageUrl` and `altText` props.
        *   It displays the provided image, centered within the app window, using a `bg-neutral-900` background.
    *   **`BskyPostsApp.tsx` Integration:**
        *   The `DisplayPost` interface already included an optional `images` array (`PostImage[]`).
        *   The `fetchPostsInternal` function was already correctly extracting image data (thumbnail, fullsize URL, alt text) from the Bluesky API response for posts with embedded images (`AppBskyEmbedImages.isView`).
        *   Image thumbnails are rendered within each post if images are present.
        *   A `handleOpenImageViewer` function was already in place, which uses the `useWindowManager` hook's `addWindow` method.
        *   Clicking an image thumbnail in `BskyPostsApp.tsx` now opens the `ImageViewerApp` in a new window. The window is titled "Image Viewer" and uses the 'image' `iconType`.
    *   **Icon Configuration:**
        *   Verified that `src/components/window/CustomIcon.tsx` already defines an 'image' `iconType` and maps it to an appropriate icon (`image.png`), so no changes were required for the image viewer window icon.

**Overall Impact:** Users can now see the creation date and time for Bluesky posts in a consistent format. If posts contain images, thumbnails are displayed, and clicking a thumbnail opens the full-size image in a dedicated, resizable image viewer window.

### Session: Web Browser App Implementation (Current Date)

**Objective:** Create a new Web Browser application capable of browsing websites within an iframe.

**Implementation Details:**

1.  **`WebBrowser.tsx` Creation:**
    *   Created a new component `src/apps/web/WebBrowser.tsx`.
    *   The component uses `ArenaWindowLayout` for a consistent window structure.
    *   It includes an `iframe` to render web content.
2.  **Toolbar & Controls:**
    *   Implemented a toolbar with:
        *   Backward and Forward navigation buttons (with SVG icons).
        *   Refresh button (with SVG icon).
        *   A URL input field.
        *   A "Go" button to load the URL.
    *   Styling for these elements is similar to `ChannelBrowser.tsx`.
3.  **Functionality:**
    *   **URL Handling:** Input URLs are sanitized (prefixed with `https://` if no protocol is present).
    *   **Navigation:** The "Go" button or pressing Enter in the URL bar loads the sanitized URL into the iframe.
    *   **History:** A simple history stack is maintained for back/forward functionality.
    *   **Refresh:** The refresh button reloads the current iframe content.
    *   **State Management:** Uses React state for `currentUrlInput`, `iframeSrc`, `history`, and `historyIndex`.
    *   **Iframe Sandbox:** Configured with common `sandbox` attributes to allow most functionalities while maintaining some security.
4.  **Initial URL:** Defaults to Google, but can be configured via the `initialUrl` prop.

**Overall Impact:** Users can now open a basic web browser within the application to navigate websites. This adds a versatile tool to the desktop environment.

### Session: Arena Channel Explorer Sorting (Current Date)

**Objective:** Ensure blocks in the Arena Channel Explorer are properly sorted by position in descending order (newest first).

**Implementation:**
- Verified that the sorting logic was already implemented in `ChannelExplorer.tsx` but was missing from the documentation.
- The component sorts content by the `position` property in descending order (highest position values first).
- This sorting ensures that newer blocks appear at the beginning of the list, with older blocks (or manually repositioned blocks) appearing later.
- Sorting is applied after all content is fetched from the API, ensuring a consistent display order regardless of pagination.

**Technical Details:**
- The sorting is implemented using JavaScript's native `Array.sort()` method with a comparison function.
- The comparison function handles potential undefined position values by defaulting to 0.
- The sort is performed before setting the content state: `allContents.sort((a, b) => (b.position || 0) - (a.position || 0))`

### Session: Viewport-Aware Window Behavior (Current Date - Please fill in)

**Objective:** Ensure windows are always contained within the browser viewport, shrinking and moving as necessary when the browser resizes or when windows are interacted with.

**Key Changes & Fixes:**

1.  **Window Interface Update (`src/hooks/useWindowManager.ts`):**
    *   Added `minWidth` and `minHeight` properties to the `Window` interface.
    *   Updated `addWindow` function to initialize these properties for new windows, using default minimum dimensions.

2.  **Viewport Adjustment Logic (`src/lib/utils.ts`):**
    *   Created a new utility function `adjustWindowToViewport`.
    *   This function takes a window's current dimensions/position and minimums, along with viewport dimensions.
    *   It calculates the necessary adjustments (new position and/or size) to ensure the window fits within the viewport, respecting its minimum dimensions. It prioritizes shrinking before moving.

3.  **Integration with Window Interactions (`src/components/window/DraggableWindow.tsx`):**
    *   Modified `handleDragStop` and `handleResizeStop` (event handlers for `react-rnd`).
    *   These handlers now use `adjustWindowToViewport` to correct the window's position and size based on the dimensions of the `WindowContainer` (the parent bounds for `react-rnd`).
    *   This ensures that user-initiated drags and resizes respect the viewport constraints.

4.  **Global Browser Resize Handling (`src/core/Desktop.tsx`):**
    *   Added a global event listener for the browser's `resize` event.
    *   On resize, this handler gets the current dimensions of the `desktop-container` (the main area for windows).
    *   It then iterates through all non-maximized windows, applying `adjustWindowToViewport` using the `desktop-container`'s dimensions.
    *   If adjustments are needed, it updates the window's state using `updateWindowPosition` and/or `updateWindowDimensions`.
    *   An initial call to this handler ensures windows are correctly placed on load.

5.  **Minimum Size Propagation:**
    *   Updated calls to `addWindow` in `Desktop.tsx` to pass default `minWidth` and `minHeight` values, ensuring these are available to the windowing system from creation.

**Overall Impact:** These changes make the windowing system more robust by preventing windows from going off-screen or becoming unusably sized due to browser viewport changes. Windows now intelligently adapt to the available space.

### Session: Window Behavior and Arena App Refactoring (Approx. 2025-04-27)

**Objective:** Fix window resizing bugs, implement dark mode scrollbars, and refactor Arena app components for better code structure.

**Key Changes & Fixes:**

1.  **Window Resizing Fix:**
    *   **Issue:** Resizing windows from the top edge caused them to snap back to their original position.
    *   **Solution:** Updated `handleResizeStop` in `src/components/window/DraggableWindow.tsx` to correctly update both dimensions and `x`/`y` position, resolving the snapping behavior.

2.  **Scrollbar Styling (Dark Mode & Cross-Browser):**
    *   **Issue:** Window scrollbars remained white in dark mode.
    *   **Solution:**
        *   Introduced `.window-content-area` class for scrollable divs.
        *   Added CSS in `src/index.css`:
            *   `color-scheme: dark;` for native dark scrollbars in Chromium.
            *   `scrollbar-color` and `scrollbar-width` for themed scrollbars in Firefox (light & dark modes).

3.  **Consistent Scrollbar Application:**
    *   **Issue:** Scrollbar styles only worked in simple windows, not in Arena apps (`ChannelBrowser`, `ChannelExplorer`).
    *   **Root Cause:** `.window-content-area` was applied incorrectly to a parent div including the toolbar.
    *   **Solution:** Moved `.window-content-area` to the correct `overflow-auto flex-1` div in both `ChannelBrowser.tsx` and `ChannelExplorer.tsx`.

4.  **Arena App Window Refactoring:**
    *   **Issue:** Duplicated window structure (toolbar + scrollable content) in `ChannelBrowser.tsx` and `ChannelExplorer.tsx`.
    *   **Solution:**
        *   Created `src/apps/arena/components/ArenaWindowLayout.tsx` to encapsulate the common layout.
        *   Refactored `ChannelBrowser.tsx` and `ChannelExplorer.tsx` to use `ArenaWindowLayout`, passing their unique toolbars and content as props.
        *   This centralized the layout logic and reduced code duplication.

### Session: Desktop Icons Implementation (Approx. 2025-04-28)

**Objective:** Add clickable desktop icons to launch applications and prevent the initial window from opening automatically.

**Key Changes:**

1.  **Disable Auto-Open:** Removed the `useEffect` in `src/core/Desktop.tsx` that previously opened the `@lok's Channels` window on startup.
2.  **Icon Configuration:**
    *   Added icon image imports (`arena.png`, `lok-computer.png`) and mappings (`arena`, `about`) to `src/components/window/CustomIcon.tsx`.
    *   Defined an array `desktopIcons` in `src/core/Desktop.tsx` specifying the name, icon, and action for each desktop shortcut (Are.na Browser, About, Config).
3.  **Icon Rendering:** Rendered the `desktopIcons` array as clickable buttons within the main desktop area in `src/core/Desktop.tsx`.
4.  **Action Linking:** Linked icon clicks to appropriate actions:
    *   `Are.na Browser` icon opens the `ChannelBrowser` window.
    *   `About` icon opens the `About` window (using the `lok-computer.png` icon).
    *   `Config` icon triggers the existing `handleOpenSettingsWindow` function (currently shows a toast).
5.  **Updated README:** Marked the 'Implement desktop icons' task as complete and added this development log entry.

### Session: Desktop Icons Refactor & Positioning (Approx. 2025-04-28)

**Objective:** Refactor desktop icon rendering into a separate component and position icons in the top-right corner, ensuring windows can move freely underneath.

**Key Changes:**

1.  **`DesktopIcons` Component:**
    *   Created `src/components/desktop/DesktopIcons.tsx`.
    *   Moved the icon definition array and rendering logic from `Desktop.tsx` to `DesktopIcons.tsx`.
    *   The component accepts `addWindow`, `handleOpenAbout`, and `handleOpenSettingsWindow` as props.
2.  **`Desktop.tsx` Refactor:**
    *   Removed the old icon logic.
    *   Imported and rendered the `<DesktopIcons />` component within the main desktop area.
    *   Passed the necessary action handlers as props to `<DesktopIcons />`.
3.  **Layout & Styling:**
    *   Positioned the `DesktopIcons` container absolutely in the top-right corner using Tailwind CSS (`absolute top-4 right-4 ... z-10`) within `DesktopIcons.tsx`.
    *   Removed padding from the main desktop area div in `Desktop.tsx`.
    *   Ensured `WindowContainer` fills the relative parent (`flex-1 relative overflow-hidden`) so windows can be dragged anywhere within that area, underneath the absolutely positioned icons.
4.  **Updated README:** Added this development log entry.

### Session: Attempted Fix for Window Content Remounting (2025-04-28)

**Objective:** Prevent window content from reloading (remounting) when minimizing/restoring windows.

**Implementation:**
- Instead of unmounting minimized windows (returning `null`), the code now keeps minimized windows in the DOM and hides them using inline styles: `visibility: hidden`, `opacity: 0`, and `pointerEvents: 'none'` on the `<Rnd>` window container.
- This was implemented in `DraggableWindow.tsx` by conditionally applying these styles when `windowProps.minimized` is true.
- The intention is to keep the React component tree (and thus internal state and effects) alive while making the window invisible and non-interactive.

**Caveat:**
- This approach may not be fully correct or robust. Some libraries (like `react-rnd`) or browser behaviors may not work well with `visibility: hidden` or `pointerEvents: none` for interactive containers. If you notice issues with minimizing/restoring or window stacking, further investigation is needed.
- A more robust solution might involve rendering minimized windows offscreen or using a dedicated minimized state container.

### Session: Restyle Window Control Buttons (2025-04-28)

**Objective:** Restyle the window minimize, maximize/restore, and close buttons to match the top bar button style.

**Implementation:**
- Updated `DraggableWindow.tsx`.
- Replaced the `window-control-button hover:bg-...` classes with `retro-button p-1` for the minimize, maximize/restore, and close buttons in the window title bar.
- This provides a consistent visual style across different button elements.

### Session: Refactor Top Bar (2025-04-28)

**Objective:** Separate the top bar UI into its own component.

**Implementation:**
- Created `src/core/TopBar.tsx`.
- Moved the JSX for the top bar (including Home, About, Featured Channels dropdown, Search, Settings, Theme Toggle buttons) from `Desktop.tsx` to `TopBar.tsx`.
- The `TopBar` component receives necessary handlers (`handleOpen...`, `toggleTheme`) and the current `theme` state as props from `Desktop.tsx`.
- Updated `Desktop.tsx` to import and render the new `<TopBar />` component.

### Session: Refactor Taskbar (2025-04-28)

**Objective:** Separate the Taskbar UI into its own component in the core directory.

**Implementation:**
- Created `src/core/Taskbar.tsx`.
- Moved the `Taskbar` component logic from `src/components/window/Taskbar.tsx` to the new file (the original file was deleted).
- Adjusted the import path for `CustomIcon` within the new `Taskbar.tsx`.
- Updated the index file `src/components/WindowManager.tsx` to re-export `Taskbar` from its new location (`@/core/Taskbar`).
- Verified that `Desktop.tsx` continues to import `Taskbar` correctly via the index file.

### Session: Remove Top Bar Buttons & Add Config App (2025-04-28)

**Objective:** Remove the Search, Settings, and Theme buttons from the TopBar and create a dedicated application for configuration, starting with theme switching.

**Implementation:**
- Removed the right-hand side buttons (Search, Settings, Theme Toggle) and their corresponding props/handlers from `TopBar.tsx`.
- Removed the unnecessary props passed to `<TopBar />` in `Desktop.tsx`.
- Created `src/apps/config/ConfigApp.tsx`.
- Added `RadioGroup` from `shadcn/ui` within `ConfigApp` to allow selecting 'Light', 'Dark', or 'System' themes.
- Used the `useTheme` hook from `next-themes` within `ConfigApp` to get and set the theme.
- Modified `handleOpenSettingsWindow` in `Desktop.tsx` to launch the `ConfigApp` component using `addWindow`.
- Corrected property names (`width`, `height`, `x`, `y`) used in the `addWindow` call.
- Ensured the 'Config' desktop icon in `DesktopIcons.tsx` correctly triggers `handleOpenSettingsWindow`.

**Fixes (Follow-up):**
- Corrected the `iconType` passed to `addWindow` for the Config App in `

### Session: ChannelExplorer Performance Optimization (Current Date)

**Objective:** Fix performance issues in the ChannelExplorer component where windows with large content would move slowly during dragging.

**Implementation Details:**

1. **Virtualization Implementation:**
   * Added `react-window` and `react-virtualized-auto-sizer` for efficient rendering
   * Implemented `FixedSizeGrid` for grid view and `FixedSizeList` for list view
   * Only renders items currently visible in the viewport

2. **Component Optimization:**
   * Created memoized versions of content item components using `React.memo`
   * Separated grid and list content into dedicated components
   * Improved grid calculations for better layout management

3. **Type Safety:**
   * Added proper TypeScript interfaces for all components
   * Fixed type issues with grid dimensions and item widths
   * Ensured compatibility with existing ContentItem components

**Impact:**
* Significantly improved window dragging performance with large content
* Reduced memory usage and DOM element count
* Maintained existing functionality while improving efficiency

### Session: Console App Enhancements (Current Date)

**Objective:** Enhance the Console app with collapsible log entries, command input functionality, comprehensive app logging, and fun easter eggs.

**Implementation Details:**

1. **Console App Improvements:**
   - Added collapsible log entries (shows first 10 lines with expand/collapse toggle)
   - Implemented interactive command system with command history (up/down arrow keys)
   - Added functional commands:
     - `help`: Show available commands with usage
     - `clear`: Clear console output
     - `apps list`: List all available applications
     - `apps open <app>`: Open a specific application
     - `apps close <app>`: Close a specific application window
     - `theme get`: Show current theme
     - `theme set <theme>`: Set theme to light/dark/system
     - `theme toggle`: Toggle between light/dark
     - `status`: Show system status (time, theme, open windows, etc.)

2. **Enhanced App Logging:**
   - Added comprehensive logging to Weather app:
     - Weather data fetching status
     - Search queries and results
     - Error handling
   - Added logging to About app:
     - App lifecycle events
     - Tab changes
     - Image loading status

3. **Easter Eggs:**
   - Added simulated system deletion for dangerous commands:
     - Triggers on commands like `rm -rf`, `format`, `deltree`
     - Shows fake deletion progress of critical system paths
     - Includes dramatic screen blackout effect
     - Ends with a friendly reminder about command safety
   - Changed console header to show `guest@lok.computer`

**Overall Impact:** The Console app now provides a fully functional command-line interface for managing the desktop environment, with proper command parsing, error handling, command history support, and fun interactive elements that enhance the user experience while subtly teaching command safety.

### Session: Console App Implementation (Current Date)

**Objective:** Create a new Console application to display internal application logs (console.log, console.error, etc.) within the desktop environment.

**Implementation Details:**

1.  **`ConsoleApp.tsx` Creation (`src/apps/console/ConsoleApp.tsx`):**
    *   Created a new React component for the Console application.
    *   **Log Capture:** Overrides global `console.log`, `console.error`, `console.warn`, and `console.info` functions.
        *   Captured messages are stored in the component's state.
        *   Original console functions are still called to ensure messages also appear in the browser's developer console.
    *   **Display:**
        *   Logs are displayed with a timestamp, log type, and the message content.
        *   Different colors are used for different log types (e.g., red for errors, yellow for warnings).
        *   Object messages are stringified using `JSON.stringify`.
        *   The log area automatically scrolls to the latest message.
    *   **Styling:** Styled to resemble a traditional terminal/console with a dark background and monospace font.
        *   Includes a header "Console Output" and a disabled input field at the bottom for aesthetics.
2.  **App Configuration (`src/config/apps.tsx`):**
    *   Added a new entry to the `APP_LIST` for the "Console" app.
    *   Specified `ConsoleApp` as the component, `console` as the `iconType` (expecting a `console.png`), and default dimensions (700x400).
3.  **Icon Integration:**
    *   The `iconType: "console"` will be mapped to `console.png` by the `CustomIcon` component (assuming `console.png` is added to the appropriate assets/public directory and `CustomIcon.tsx` is updated if necessary to recognize this new type, or if it dynamically loads based on `iconType` string).
4.  **Accessibility:** The Console app is automatically available via Desktop Icons and the App Menu in the TopBar, as these components iterate over `APP_LIST`.

**Overall Impact:** Users can now open a Console window to view internal application logs, aiding in development and debugging. The console captures various log levels and displays them in a user-friendly, styled interface.

### Session: Fixed Console App Titlebar Clipping Issue (Current Date)

**Objective:** Fix an issue where the ConsoleApp's window titlebar appeared visually clipped or shorter than other app windows.

**Issue Analysis:**
- The `ConsoleApp` caused its window titlebar to appear visually clipped after initialization
- This was traced to the `scrollIntoView({ behavior: 'smooth' })` auto-scroll implementation
- The smooth scrolling animation was causing layout shifts affecting the parent window container

**Implementation:**
1. Modified the auto-scroll method in `ConsoleApp.tsx`:
   - Replaced `scrollIntoView({ behavior: 'smooth' })` with direct `scrollContainer.scrollTop = scrollContainer.scrollHeight`
   - This maintains the functionality of auto-scrolling to the latest log entry
   - But avoids the layout shifts that were causing the titlebar to appear clipped

**Broader Implications:**
- Similar issues could occur in other components that use smooth scrolling in windowed contexts
- Animated scrolling behaviors can have unexpected effects on parent container layout
- When implementing auto-scroll in windowed components, prefer direct `scrollTop` manipulation over animated `scrollIntoView`

**Testing:**
- Verified that the ConsoleApp window now maintains proper titlebar height consistent with other app windows
- Confirmed auto-scroll functionality still works correctly

### Session: AI Chat Implementation (Approx. 2025-04-29)

**Objective:** Transform the dummy Talk to AI app into a fully functional AI chatbot with persistent history and OpenAI-compatible API integration.

**Key Changes:**

1. **Worker.js Updates:**
   - Added new `/api/chat` endpoint that forwards requests to OpenAI-compatible API
   - Implemented proper error handling and response formatting
   - Added environment variable support for AI_BASE_URL and AI_API_KEY

2. **TalkToAI Component Enhancements:**
   - Added localStorage integration for persistent chat history
   - Implemented message history limit (10 messages) for API requests
   - Added loading states and error handling with toast notifications
   - Added clear chat history functionality
   - Improved UI with loading states and disabled states during API calls

3. **Features Added:**
   - [x] Persistent chat history using localStorage
   - [x] Integration with OpenAI-compatible API endpoint
   - [x] Clear chat history button
   - [x] Loading states and error handling
   - [x] Message history limit for API requests

4. **Technical Details:**
   - Uses environment variables in Cloudflare Worker for API configuration
   - Implements proper message format conversion for OpenAI API
   - Maintains chat history up to 10 rounds for context
   - Provides user feedback for all operations with toast notifications

### Session: Guestbook App Implementation (Current Date)

**Objective:** Add a new "Guestbook" application that embeds a functional guestbook service while maintaining the project's styling consistency.

**Implementation Details:**

1. **`GuestbookApp.tsx` Creation (`src/apps/guestbook/GuestbookApp.tsx`):**
   - Created a new React component for the Guestbook application
   - **Script Integration:** Dynamically loads the external guestbook JavaScript from `guestbooks.meadow.cafe`
   - **Proper Cleanup:** Removes the script when component unmounts to prevent memory leaks
   - **Form Styling:** Adapts the original guestbook HTML to use project's CSS classes:
     - Uses `search-input` class for input fields and textarea
     - Uses `retro-button` class for the submit button
     - Applies project's color scheme and spacing patterns
   - **Required Elements Preserved:** Maintains all required IDs and name attributes as specified in the documentation

2. **Icon Integration:**
   - Added `mail.png` icon import to `CustomIcon.tsx`
   - Created `mail` iconType mapping for the guestbook app

3. **App Configuration (`src/config/apps.tsx`):**
   - Added new entry to `APP_LIST` for "Guestbook" app
   - Set appropriate default window dimensions (500x600)
   - Configured to use the `mail` icon type

4. **Styling Consistency:**
   - Preserved all original guestbook functionality while adapting visual appearance
   - Used project's form input styling (`search-input`) and button styling (`retro-button`)
   - Applied consistent spacing, colors, and typography
   - Maintained responsive layout with max-width container

**Key Features:**
- Functional guestbook form with name, website, and message fields
- Dynamic loading and cleanup of external guestbook script
- Consistent styling with the rest of the lok.computer interface
- Proper error handling display area
- Messages display section that populates via the external script

**Overall Impact:** Users can now access a fully functional guestbook that allows visitors to leave messages, while the interface seamlessly integrates with the project's retro computer aesthetic.

### Session: Single Instance App Management (Current Date)

**Objective:** Implement a clean system to control whether apps can have multiple instances or should focus existing windows when activated.

**Implementation Details:**

1. **App Configuration Updates (`src/config/apps.tsx`):**
   - Added `singleInstance?: boolean` property to `AppConfig` interface
   - Configured specific apps to use single instance mode:
     - **Guestbook**: `singleInstance: true`
     - **Config**: `singleInstance: true` 
     - **AI Talk**: `singleInstance: true`
     - **About**: `singleInstance: true`

2. **Window Manager Enhancement (`src/hooks/useWindowManager.ts`):**
   - Added new `addOrFocusWindow` function to handle single instance logic
   - Function checks if a window with the same title already exists
   - If existing window found: brings it to front and focuses it
   - If no existing window: creates new window normally
   - Updated interface and context to include the new function

3. **Component Integration:**
   - **DesktopIcons**: Updated to use `addOrFocusWindow` for single instance apps
   - **TopBar Menu**: Updated app menu to respect single instance configuration
   - **Desktop Handlers**: Updated special handlers for About and Config
   - **Console App**: Updated `apps open` command to respect single instance settings

4. **User Experience:**
   - **Single Instance Apps**: Clicking icon/menu item focuses existing window instead of creating duplicate
   - **Multi Instance Apps**: Continue to work as before, creating new windows each time
   - **Seamless Transition**: No visual changes, just improved behavior for designated apps

**Affected Apps:**
- ✅ **Guestbook**: Only one instance (makes sense for a single guestbook)
- ✅ **Config**: Only one settings window needed
- ✅ **AI Talk**: Single conversation thread per session
- ✅ **About**: One about window is sufficient
- 🔄 **Other Apps**: Can still open multiple instances (Are.na, Web, Weather, etc.)

**Overall Impact:** Provides a cleaner desktop experience by preventing unnecessary duplicate windows for apps that conceptually should only have one instance, while maintaining flexibility for apps that benefit from multiple instances.
## Appendix: the original roadmap (2025)

The plan the project started from, kept for history. Most of it shipped; the rest was overtaken.



This project aims to evolve from a simple Are.na browser into a functional, multi-app desktop environment.

### Phase 1: Core Refactoring (Completed)

*   **Objective:** Establish a scalable, modular architecture.
*   [x] Define `core` (desktop shell) and `apps` structure.
*   [x] Move `Desktop` component logic to `src/core/Desktop.tsx`.
*   [x] Move Are.na related components (`ChannelBrowser`, `ChannelExplorer`, `BlockViewer`) from `src/components/` into `src/apps/arena/`.
*   [x] Move `About` component from `src/components/` into `src/apps/about/`.
*   [x] Update all imports in `src/core/Desktop.tsx` to reflect new component locations.
*   [x] Verify the basic desktop shell loads and can launch the refactored Are.na and About apps.

### Phase 2: Desktop Enhancements (In Progress)

*   **Objective:** Build out the core desktop interface features.
*   [x] Implement draggable and resizable windows (potentially using libraries like `react-draggable`, `react-rnd`).
*   [x] Refine taskbar functionality (e.g., show icons for open apps, minimize/restore windows).
*   [x] Implement desktop icons that launch their respective applications.
*   [x] Improve overall window management logic within `WindowManager`.
*   [x] Change window minimize maximize icon.
*   [x] Remove right-side top bar buttons (Search, Settings, Theme); add dedicated Config app for theme settings.
*   [x] Add status bar and date time.
*   [x] Remove toast related stuff. (it's shadcn-ui)

### Phase 2.1: Enhancements

**Objective:** Improve current functionality.

#### Completed Enhancements:

*   [x] Search bar input support slug browsing.
*   [x] Change the not found text (channel browser).
*   [x] Windows resize don't strech icon size when icon count doesn't fill one row.
*   [x] Refactor: double click to trigger icon action.
*   [x] Blocks count in channel fix.
*   [x] Add system color mode support.
*   [x] Stylize theme switch buttons.
*   [x] Add "Talk to AI" chat interface app with dummy responses.

#### Pending Enhancements:

*   [ ] Lightbox browsing for are.na explorer.
*   [ ] Support mobile devices. Add special logic for mobile display.
    *  [x] first of all, allow user to use touchscreen to double click, click on minimize, maximize, restore, close and other actions. (Changed to single click for icons/items on mobile, window controls are single tap)
    *  on mobile, the window should take up exact width of the screen.
    *  the first window would start at x=0, y=0.
    *  the windows would stack vertically on each other, exposing the title bar of each window, (second windows start at x=0, y=height of windows title bar, third windows start at x=0, y=height of windows title bar + height of windows title bar, etc) with the topmost window being the active one, staying on the biggest y-position. so that all the windows title bars are visible.
    * when click on a not topmost window title bar, that window would be moved to the top of the stack. and would be sent to the biggest y-position.
*   [x] Add wallpaper change.
*   [ ] `localStorage` for Window positions and dimensions. remember user's open windows, windows positions and dimensions across sessions (refresh, close, reopen). 
*   [ ] Save window states (position, size, open/closed) after refresh (using `localStorage` maybe).
*   [x] Text shadow for desktop icons.
*   [ ] CommitMono font overall.
*   [x] Browser window resize to move and shrink metaphor window.
*   [ ] Allow user to move past border-b.
*   [x] Add drop down app menu to topbar.
*   [x] Add calendar flyout to topbar time display.
*   [x] Add analog clock to calendar flyout.
*   [x] Refactor the app list and icon files. Provide a universal app list.
*   [ ] Multiple instances of the same app?
*   [ ] Make certain are.na channels open in list view.

### Phase 3: New App Development

*   **Objective:** Expand the available applications.
*   [x] Develop `Weather` app module (fetching data from an API).
*   [/] Develop `Bsky Posts` app module (getting latest posts from Bluesky with image viewer).
*   [x] Develop `Console` app module (displays console.log, .error, .warn, .info messages from the application).
*   [ ] Develop `Status` app module (showing latest status log from status.lol).
*   [ ] Develop `Guestbook` app module (allow users to leave messages).
*   [ ] Develop `Mailto` app module (iframe of mailbird.co).
*   [ ] Develop `Shelf` app module (showing my movies, series, books, music, etc from neodb.social).
*   [x] Develop `Link Web` app module (visualizing links/connections).
*   [x] Develop `Browser` app module (basic iframe-based browser).
*   [x] Develop `Talk to AI` app module (chat interface with dummy responses).
*   [x] Rebuild `Talk to AI` as `Ask AI` on TypeSafe's Jev decision model: a fast LLM plans typed questions, Jev answers, and the result is JSON keyed by the requested properties.
*   [x] Develop `Media` app module (audio and video player with playlist, spectrum analyzer, Media Session controls, and hand-off from Are.na and the fediverse reader).
*   [x] Media and Images accept Are.na links: a channel queues its audio and video blocks or opens as an image gallery, audio and video blocks open straight in Media, and Images is on the desktop.
*   [x] Add desktop themes: `lok`, plus `98`, `XP`, and `7` after 98.css, XP.css, and 7.css, with a classic taskbar layout.
*   [x] Develop `Notepad` (plain text, Markdown with preview, basic rich text; saved in the browser), `Clock` (Internet time, local time, world clock), `Calculator` (desk calculator with a tape) and `Chance` (dice, coin, cards, tarot with an Ask AI hand-off).

### Phase 4: Persistence & Polish

*   **Objective:** Improve usability and robustness.
*   [ ] Persist window states (position, size, open/closed) using `localStorage`.
*   [ ] Add unit and integration tests.
*   [ ] Refine UI/UX across the shell and apps.
*   [ ] Optimize performance.
*   [ ] Configure deployment (e.g., using Netlify, Vercel).


/**
 * Release notes shown in About's Changelog tab.
 *
 * Newest first. Versions before 2.0.7 were never numbered, so the early
 * entries carry the era instead of a number. Dates are the commit dates.
 * Add an entry here when package.json's version changes.
 */
export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  notes: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '4.0.0',
    date: '2026-12-23',
    title: 'Ten systems, each its own',
    notes: [
      'Every theme is drawn the way its system drew things, app by app: lists, sidebars, tabs, toolbars, status bars, dialogs and the changelog in 98, XP, 7, System, TUI, CS 1.6, BeOS, Palm and Glass, with a Clock and a Calculator made for each.',
      'Glass is glass over the live page: the Dock, menus, the launcher, notifications and alerts bend the windows, video and scrolling behind them as they happen, where they used to be photographed. Menus are a Mac’s thick glass, and notifications are a Mac’s cards.',
      'The Console is a shell: a prompt that follows the output, a home directory and the usual folders to ls, cd and cat, Tab completion, history that survives a reload, fastfetch when it opens, and logs to follow what the system is doing.',
      'Shelf previews an entry in a pane beside the covers, opens it in its own window on a double-click, and shows lok’s long reviews; its category marks are pixel glyphs, with no font to download.',
      'Clock gains Berlin, a stopwatch with laps and a countdown timer, each on its own tab; both keep time through a reload.',
      'Calculator keeps its keys at any window size, and its tape opens beside them.',
      'Config’s wallpaper page shows the picture in use, the theme’s own included, above every choice, and remembers the ones you added.',
      'Changelog is its own tab in About, and Links copies a button’s code from a field with a Copy button beside it.',
      'Restart comes back to an empty desktop, with settings untouched.',
      'Lighter with many windows open: far fewer graphics layers per window in every theme, which is what made panes blink in XP, BeOS and Glass; the boot screen no longer waits on a font from another site.',
      'One submenu shows at a time, dialogs keep their frames in XP, and a window pulled near the top keeps its shadow in Glass.',
    ],
  },
  {
    version: '3.6.0',
    date: '2026-12-15',
    title: 'One DOS',
    notes: [
      'Windows in the one-at-a-time themes (TUI, Palm) keep only Close: there is nothing to minimize, zoom or shade.',
      'TUI and 386 are one theme now, TUI: Turbo Vision’s blue windows in double-line frames, with 386’s grey dialogs and menus, red hot-key letters and cyan fields.',
      'It is text mode, so one window fills the screen at a time, between the menu bar on the top row and a status line on the bottom one.',
      'The status line lists Home and the open windows; Alt+1 to Alt+9 switch between them and Alt+0 shows the desktop.',
      'Choosing TUI asks first, because every open window is resized; any other theme brings the floating windows back as they were.',
      'If you had chosen 386, you now get TUI. The kernel panic screen is DOS’s “Abort, Retry, Fail?”.',
      'Muted text in TUI is readable on the blue, and Chance’s table is blue like every other window.',
    ],
  },
  {
    version: '3.5.0',
    date: '2026-12-10',
    title: 'Glass',
    notes: [
      'A new theme, Glass: a modern Mac in light and dark, with a menu bar, traffic-light windows, a Dock and a wallpaper.',
      'Its controls are Liquid Glass UI’s own: buttons, segmented controls and tabs, switches, sliders, dropdowns, menus, the Dock, the launcher, alerts and notifications are real liquid glass that bends what lies behind it.',
      'Point at a Dock item for its window’s name; the first item opens the launcher, whose kinds of result bud off the empty field as droplets.',
      'Glass honours reduced transparency and reduced motion, and has its own kernel panic screen.',
      'Its menu bar is clear over the wallpaper, toolbars belong to the title bar, menus are one frosted material, and the Dock is a shelf of large icons; windows open with a short scale and fade.',
      'Glass stays smooth with many windows open: controls in windows no longer redraw on every mouse move, and the Dock re-reads what is behind it only when that changes.',
      'Guestbook, Fedi, Bsky and Are.na show one message per loading, empty or failed state, with a retry where a load failed.',
      'A share link opens its windows on top of the ones you had, and reloading it reuses them instead of adding copies.',
      'Glass has a new wallpaper, Basic Apple Guy’s macOS Golden Gate, a Launchpad rocket on the Dock, traffic lights in macOS 27’s colours that brighten while pressed, evenly spaced toolbars, and rounded pictures, cards and avatars.',
      'Web opens on leonwong.xyz.',
      'Under the hood: lok now runs on React 19.',
    ],
  },
  {
    version: '3.4.0',
    date: '2026-11-25',
    title: 'One of everything',
    notes: [
      'Settings and recent apps are kept even when you reload right after changing them, and the Are.na channel list refreshes everywhere at once.',
      'Escape closes every menu and popup, dropdowns highlight one row at a time, and the launcher highlights like a menu in every theme.',
      'Clear in Chance’s history and Calculator’s tape asks first, and a confirm button now waits for you instead of timing out.',
      'A dragged desktop icon stays above the windows, Notepad links with & in them work, and iPad portrait gets the desktop layout.',
      'Under the hood: one shared way to save, copy, measure, escape, stack and confirm, each with a test that keeps copies from coming back.',
    ],
  },
  {
    version: '3.3.0',
    date: '2026-11-25',
    title: 'Eight tables of chance',
    notes: [
      'Chance has four new tables: M8gic (shake the black ball for an answer), I Ching (cast a hexagram with three Qing coins), Moon blocks (throw the jiaobei until the question is answered, as seriously as you like) and Wheel (spin for lunch, a film or who pays, or your own list).',
      'Every Chance table works the same way: change things where they lie, one button (or Space) to play, history beside it that you can hide. Cards are dealt from the deck, tarot cards turn over before their reading types out, dice are thrown and tumble (the d4 too), and coins are sized to the window.',
      'Ten real coins to flip, from a 1909 Lincoln cent to a Kangxi Tongbao with its square hole, and each photograph credited in About.',
      'Tabs that need two rows keep the selected row next to the page, and every dropdown draws its theme’s arrow with room around it.',
    ],
  },
  {
    version: '3.2.1',
    date: '2026-11-25',
    title: 'Nothing lost on a reload',
    notes: [
      'A change made just before closing a window or reloading the page is kept, window positions and open tabs included.',
      'Are.na channels, feeds and the weather show what was saved last time at once and refresh behind it, instead of waiting on the network.',
    ],
  },
  {
    version: '3.2.0',
    date: '2026-11-24',
    title: 'Cards, a coin and a calmer desk',
    notes: [
      'Chance: tarot readings show the 1909 Rider–Waite–Smith cards, turned over as they load and upside down when reversed; the coin is a real 1909 Lincoln cent. Every tab is laid out like a table, and nothing grows huge in a big window.',
      'The Calculator is rebuilt on one aligned grid, with = as the one dark key and the tape beside it in a wide window.',
      'Dropdowns open a list drawn in your theme instead of the system one; lok also draws its own checkboxes and sliders.',
      'Faint text across the desktop is easier to read, and lok’s small labels are in sentence case.',
      'Shelf shows whole titles with a book, film or TV mark on each cover; Weather fits small windows; Fedi shows custom emoji; a channel opened from a link shows its real name; Clock spells St John’s and N’Djamena properly.',
    ],
  },
  {
    version: '3.1.10',
    date: '2026-10-22',
    title: 'Icons that stay put',
    notes: [
      'With snapping off, a desktop icon you placed keeps its distance from the right edge when the window resizes, moving with the icons still in their columns instead of drifting against them.',
      'Links: new buttons for Shuyu Pixelart, ENCOM一号机, matling.fit, IndieWeb and Webmention; 鹅玉 has moved to eyu.at.',
    ],
  },
  {
    version: '3.1.9',
    date: '2026-10-14',
    title: 'One Worker',
    notes: [
      'lok.computer now runs as a single Cloudflare Worker instead of a Pages site beside an API Worker, so the desktop and its API always ship together.',
      'The XP, 7 and CS 1.6 theme swatches show their wallpapers again.',
      'A missing file gets a 404 instead of the desktop page, which a browser could keep for a year in place of the real file.',
      '/api answers with the API index instead of the desktop.',
      'The privacy page now covers the self-hosted Umami analytics and where its server is.',
      'Opening /privacy, /contact or /developers shows the text in a plain document window, with a button to copy all of it.',
    ],
  },
  {
    version: '3.1.8',
    date: '2026-10-12',
    title: 'Palm on a desk, BeOS in its own type',
    notes: [
      'A shaded window launched again blinks its title bar, so a double-click on its icon is seen to land.',
      'Palm on a large screen keeps its menus, calendar, search and right-click menus inside the phone frame; choosing Palm there asks first, since the desktop shrinks with it.',
      'Nested menus (the Are.na channels under Applications) open beside their item in every theme instead of inside a scrolling list.',
      'Palm: solid scrollbar thumbs with pixel arrows, a muted placeholder, option rows that fit the frame, and a tab bar that scrolls with the mouse wheel.',
      'BeOS is set in the screen fonts beos-css traced from BeOS R5 (Swiss 721 and ProFont) instead of the system Helvetica.',
      'The analog clock in the calendar flyout opens the Clock app.',
    ],
  },
  {
    version: '3.1.7',
    date: '2026-10-12',
    title: 'A steadier shade',
    notes: [
      'The shade animation rolls the real frame up and down: the title, its icon and the controls stay put the whole way instead of swapping for a stand-in, and on BeOS the tab widens to the frame as it rolls.',
    ],
  },
  {
    version: '3.1.6',
    date: '2026-10-12',
    title: 'Pips, headings and a shade that moves',
    notes: [
      'Shading a window is animated like minimize and restore: the frame rolls up to its title bar and back down. On BeOS a shaded tab spans the whole frame, so it can be dragged right up to an edge.',
      'BeOS stacks hold together: focusing a freshly stacked pair raises both tabs, and stacks dissolve under any theme without tab stacking, including a restored session.',
      'List headings look like each system\'s Explorer columns: 7\'s white gradient with separators, XP\'s flat header, 98\'s raised bevel, a thin band on System, a blue bar on TUI, bordered cells on Palm, a gray strip on BeOS.',
      'Six-sided dice show pips, ivory with black spots and a red one and four. Chance can include two jokers, and earlier draws fill the space under the hand in rows instead of a single strip.',
      'The planner\'s own answers in Ask AI type out like the rest.',
      'Submenus on phones open on the side with room and never run off the screen; a tap-opened submenu stays open. Taskbars fade the edge their buttons run past, and the start button keeps its size however crowded the strip.',
      'A shaded 7 window keeps its glass: the sheen no longer cuts a hard line across a short frame. The launcher under 7 lost a stray vertical line.',
    ],
  },
  {
    version: '3.1.5',
    date: '2026-10-12',
    title: 'Stacked tabs, straight answers',
    notes: [
      'BeOS stacks windows: drop a tab on another window\'s tab and the two share a frame, their tabs side by side in a strip. Click a tab to bring that window up; drag any tab to move the stack; hold Shift while dragging (or use "Detach from stack" in the window menu) to pull one out.',
      'Ask AI no longer refuses what Jev cannot judge: a tarot reading, a poem, a sum. The planner answers in prose itself and says so.',
      'Text fields show a focus ring only when you reach them with the keyboard; a click or tap leaves them clean in every theme, the Console and the launcher included. Fields next to buttons are the same height as the buttons.',
      'On phones the bars keep clear of the status bar and the home indicator, the status bar takes the top bar\'s colour, and Palm\'s large icons keep their labels.',
      'Chance\'s cards are ivory with black and red ink in every theme; earlier draws stay on the table in a strip of small cards, with a Clear button.',
      'A fresh install opens the desktop sooner: the boot screen no longer waits for every chunk and image to download before showing it.',
    ],
  },
  {
    version: '3.1.4',
    date: '2026-10-11',
    title: 'Install it, and a handheld',
    notes: [
      'lok.computer installs as an app: a service worker keeps the shell and everything the boot screen warms, so after one visit the desktop opens with no connection at all, and iPhones add it to the home screen full-screen.',
      'A Palm theme: one app fills the screen, a tab bar below switches between them, and on a big screen the desktop sits in a phone-sized frame in the middle.',
      'A kernel panic on a Palm is the Fatal Exception dialog.',
    ],
  },
  {
    version: '3.1.3',
    date: '2026-10-11',
    title: 'BeOS, panics and a BIOS',
    notes: [
      'A BeOS theme: yellow window tabs that are the drag handle, a gray Deskbar, bevelled controls and the blue-green desktop, after beos-css.',
      'A kernel panic now looks the way each system’s would: a blue screen on 98, XP and 7, the bomb on System, a Guru Meditation on TUI, "Abort, Retry, Fail?" on 386, a Host_Error on CS 1.6, Kernel Debugging Land on BeOS. Every way out still plays the song.',
      'The boot screen reports real numbers: script and asset bytes, the Are.na index latency and cache hit rate, browser storage and heap, and how many windows came back.',
      'Hold DEL during boot (or press the DEL button) for a blue setup utility that edits the same settings as Config: theme, color mode, wallpaper, CRT, the cat, icons, double-click. F10 saves, Esc puts everything back.',
    ],
  },
  {
    version: '3.1.2',
    date: '2026-10-11',
    title: 'Four new apps',
    notes: [
      'Notepad: notes saved in this browser, as plain text, Markdown with a preview, or basic rich text; download any note as a file.',
      'Clock: Internet time in beats, your local time, and a world clock you can add zones to (Hong Kong, Tokyo, Hà Nội, Los Angeles, New York, London and Kyiv to start).',
      'Calculator: a desk calculator with a tape, keyboard entry, and a repeat-equals.',
      'Chance: dice (up to twelve, any shape), a coin, cards from a 52-card deck, and tarot with an "Ask AI" button for the reading. Randomness is an illusion here; never use it for secrets.',
      'Ask AI accepts a question handed over by another app.',
    ],
  },
  {
    version: '3.1.1',
    date: '2026-10-11',
    title: 'A desktop that behaves like one',
    notes: [
      'Windows snap to a half or a quarter of the desktop: hold Alt while dragging, or drag the pointer to the desktop\'s edge.',
      'Window shade rolls a window up to its title bar, from the window menu or on double-click (Config › Desktop).',
      'Search (⌘K / Ctrl+K) finds apps and Are.na channels; the magnifier beside the clock opens it too.',
      'Right-click the desktop for icon size, snapping, hiding icons and tidy up; icons, title bars and taskbar buttons have menus as well.',
      'Desktop icons come in three sizes and can sit anywhere once snapping is off.',
      'The system menu groups Applications and Recent, with Search, About, Config, Check for updates and Restart beside them.',
      'Images and the Are.na preview say "Loading image…" instead of showing the previous picture while the next one downloads.',
      'The CRT flicker stays off for anyone who asked their system for reduced motion.',
    ],
  },
  {
    version: '3.0.7',
    date: '2026-10-10',
    title: 'Spring cleaning',
    notes: [
      'The clock shows the local date again; it used to flip to the UTC date near midnight.',
      'Console, channel and playlist scrolling stays inside its own window.',
      'A lighter first load: the router and unused UI libraries are gone, and icons travel as files instead of inline data.',
      'Window menus stay on screen, and settings sliders no longer write on every tick.',
      'Share Window says when it has copied, and the link reopens the window as you left it.',
      'Fedi and Shelf requests are rate limited per visitor, like Ask AI.',
      'Window buttons and the title-bar menu answer a tap on phones.',
      'Images suggests whichever channels carry the 🜳 mark on Are.na.',
      'The setup screen fits a phone; its buttons used to hide behind the browser toolbar.',
    ],
  },
  {
    version: '3.0.6',
    date: '2026-10-10',
    title: 'Move things around',
    notes: [
      'Desktop icons can be dragged into any order; the order is remembered.',
      'This changelog, at the bottom of About.',
      'Self-hosted analytics: one pageview per visit and app-open counts, nothing personal.',
    ],
  },
  {
    version: '3.0.5',
    date: '2026-10-09',
    title: 'Worker on a diet',
    notes: [
      'Dropped the unused chat and Bluesky proxies; the Worker went from 1.8 MB to 47 KB.',
      'Ask AI needs its planner model set explicitly, no silent fallback.',
    ],
  },
  {
    version: '3.0.4',
    date: '2026-10-09',
    title: 'Grid manners',
    notes: [
      'A lone filtered Are.na block keeps its card size instead of filling the row.',
      'System theme: toolbar labels centred, code text at a proper 9 pt Monaco.',
    ],
  },
  {
    version: '3.0.3',
    date: '2026-10-09',
    title: 'Holds, loops and going offline',
    notes: [
      'A clip opened from Are.na or a feed plays once and stops; short videos loop like GIFs.',
      'Wallpapers moved to their own layer, so dragging windows no longer flickers.',
      'The desktop stopped nudging every window when Ask AI answered.',
      'Offline mode: feeds and weather show their last copy, an OFFLINE readout sits by the clock.',
    ],
  },
  {
    version: '3.0.2',
    date: '2026-10-09',
    title: 'Bliss, actually',
    notes: [
      'XP and 7 finally paint Bliss and Harmony on the real desktop.',
      'Media and Images accept Are.na channels and blocks; double-click a clip to play it.',
      'Ask AI plans with gpt-6-luna, answers in your language, and knows what day it is.',
      'Taskbar scrolls again; boot screens stay monospace in every theme.',
    ],
  },
  {
    version: '3.0.1',
    date: '2026-10-08',
    title: 'Eight skins',
    notes: [
      'Four more themes: System (one-bit Mac), TUI, 386 and Counter-Strike 1.6.',
      'Every app icon redrawn as pixel art from one script.',
      'Ask AI became one question in, one calibrated answer out.',
    ],
  },
  {
    version: '3.0.0',
    date: '2026-10-08',
    title: 'The big one',
    notes: [
      'A theme engine with Windows 98, XP and 7 skins, taskbar and Start menu included.',
      'Media: a cassette-deck player with a spectrum analyser and a public-domain library.',
      'Ask AI rebuilt on TypeSafe Jev: typed questions, probabilities, confidence.',
    ],
  },
  {
    version: '2.0.10',
    date: '2026-07-27',
    title: 'One catalog to rule them all',
    notes: [
      'Every app is described once: identity, loader, defaults, deep link, restore.',
      'Bluesky and Fediverse share one feed renderer.',
    ],
  },
  {
    version: '2.0.7',
    date: '2026-07-22',
    title: 'Boot sequence',
    notes: [
      'TTY boot screen, first-run setup, update checks, reboot and kernel panic.',
      'The whole desktop adopted the Are.na Blocks Canvas look, light and dark.',
      'Windows minimise with a measured animation and come back where they were.',
    ],
  },
  {
    version: 'early',
    date: '2026-03-12',
    title: 'Are.na v3 and more buttons',
    notes: [
      'Moved to the Are.na v3 API.',
      'Deep links for every window, a context menu, and a share-URL that follows what you view.',
      'More 88×31 buttons than anyone asked for.',
    ],
  },
  {
    version: 'early',
    date: '2026-01-05',
    title: 'CRT glow',
    notes: [
      'A configurable CRT effect: scanlines, flicker, RGB offset, curvature.',
      'Images zoom, pan and auto-fit.',
    ],
  },
  {
    version: 'early',
    date: '2025-12-25',
    title: 'IndexedDB and a cat',
    notes: [
      'App state and API caches moved into IndexedDB.',
      'Oneko follows the cursor; Buttons app; NeoDB shelf; Swatch Internet Time on the calendar.',
    ],
  },
  {
    version: 'early',
    date: '2025-11-26',
    title: 'Fediverse',
    notes: [
      'Fedi app with profile and feed, Bluesky profile header, Are.na preview panel and link thumbnails.',
    ],
  },
  {
    version: 'early',
    date: '2025-06-09',
    title: 'Apps galore',
    notes: [
      'Weather, Bsky, Browser, Console, Links and Guestbook, one after another.',
      'Single-instance apps, the app menu and the calendar flyout.',
    ],
  },
  {
    version: 'early',
    date: '2025-04-27',
    title: 'Hello, world',
    notes: [
      'Draggable windows, desktop icons, an Are.na browser and a wallpaper picker.',
      'A computer within a computer.',
    ],
  },
];

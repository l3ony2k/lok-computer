# Notice

## What the licence covers

The **source code** of lok.computer is Copyright © 2025–2026 Leon Wong and licensed under the GNU Affero General Public License, version 3 or (at your option) any later version. The full text is in [LICENSE](LICENSE).

These are **not** licensed and remain all rights reserved, even where they sit inside licensed source files:

- **The name and brand:** "lok.computer", "Lok", and the L3 logo, including `public/favicon.*`, `public/apple-touch-icon.png`, `public/web-app-manifest-*.png`, `public/og-image.webp`, and the site's own 88×31 and 80×15 buttons (`public/88x31*.gif`, `public/80x15*.gif`, `src/assets/buttons/l3on.gif`, `src/assets/buttons/88x31-*.gif`).
- **My writing:** the prose in the About app, the changelog entries in `src/apps/about/changelog.ts`, `public/llms.txt`, `public/llms-full.txt`, `public/agent-instructions.md`, and the page text in `worker/agent-content.ts`.
- **Content the site displays:** Are.na channels and blocks, fediverse and Bluesky posts, and NeoDB shelf entries. None of it is stored in this repository; the apps fetch it at runtime, and much of it belongs to the people who made it.

If you fork the project, replace these with your own.

## Third-party material

Everything below keeps its own terms. Nothing here is licensed by me, and the AGPL does not apply to it.

### Theme stylesheets

The skins in `src/themes/` adapt styles, glyphs and values from these projects. Each project's licence is kept next to the theme that uses it.

| Theme | Built on | Licence | Copy of licence |
|---|---|---|---|
| 98 | [98.css](https://github.com/jdan/98.css) by Jordan Scales | MIT | `src/themes/98/LICENSE` |
| XP | [XP.css](https://github.com/botoxparty/XP.css) by Adam Hammad and Jordan Scales | MIT | `src/themes/xp/LICENSE` |
| 7 | [7.css](https://github.com/khang-nd/7.css) by Khang Nguyen Duy | MIT | `src/themes/7/LICENSE` |
| System | [system.css](https://github.com/sakofchit/system.css) by Sakun Acharige | MIT | `src/themes/system/LICENSE` |
| TUI | [TuiCss](https://github.com/vinibiavatti1/TuiCss) by Vinicius Reif Biavatti | MIT | `src/themes/tui/LICENSE` |
| 386 | [BOOTSTRA.386](https://github.com/kristopolous/BOOTSTRA.386) by Chris McKenzie | Apache-2.0 | `src/themes/386/LICENSE` |
| CS 1.6 | [cs16.css](https://github.com/ekmas/cs16.css) by Samuel Breznjak | MIT | `src/themes/cs16/LICENSE` |
| BeOS | [beos-css](https://beta.mtechnic.me/) by mtechnic | not stated | — |
| Glass | [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) by Bilal Abdullah Gürşen: its WebGL2 engine (`engine.ts`, `dom-snapshot.ts`, `glass-layer.tsx`) is vendored in `src/themes/glass/liquid-glass/` as published, except that `GlassStyles` injects its sheet once for React 18; the Dock is drawn with it and the CSS glass follows its fallback look | MIT | `src/themes/glass/liquid-glass/LICENSE` |

### Fonts

| Files | Font | Source and terms |
|---|---|---|
| `src/themes/98/fonts/ms_sans_serif*.woff2` | Pixelated MS Sans Serif | As distributed with 98.css; a pixel recreation of Microsoft's MS Sans Serif |
| `src/themes/98/fonts/PerfectDOSVGA437Win.woff2`, `src/themes/tui/fonts/PerfectDOSVGA437Win.woff2` | Perfect DOS VGA 437 | By Zeh Fernando, distributed as a free font |
| `src/themes/386/fonts/Fixedsys500c.woff2` | Fixedsys Excelsior 5.00c | By Darien Valentine and contributors, GNU GPL; see `src/themes/386/fonts/LICENSE` |
| `src/themes/system/fonts/*.woff2` | ChicagoFLF, ChiKareGo2, FindersKeepers | As distributed with system.css; recreations of Apple's Chicago and Geneva |
| `src/themes/cs16/fonts/ArialPixel.woff2` | ArialPixel | As distributed with cs16.css |
| `src/themes/beos/fonts/swis721-*.woff2` | Swis721 BT Coverage | From beos-css, traced from BeOS R5's screen font; Swiss 721 is a typeface of Bitstream (now Monotype) |
| `src/themes/beos/fonts/profont-coverage.woff2` | ProFont Coverage | From beos-css, traced from BeOS R5's screen font; ProFont by Tobias Jung, Carl Osterwald and Stephen C. Gilardi |

### Images

| Files | What | Owner |
|---|---|---|
| `src/themes/xp/bliss.webp`, `public/theme-previews/bliss.webp` | Bliss, the Windows XP wallpaper (photograph by Charles O'Rear) | Microsoft |
| `src/themes/7/harmony.webp`, `public/theme-previews/harmony.webp` | Harmony, the Windows 7 wallpaper | Microsoft |
| `src/themes/cs16/background.webp`, `public/theme-previews/cs16.webp` | Counter-Strike 1.6 menu background | Valve |
| `src/themes/cs16/icons/steam.svg` | Steam logo | Valve |
| `src/themes/glass/wallpaper.webp` | The Glass theme's abstract wallpaper, made for lok.computer with an image model | Leon Wong; all rights reserved like the rest of the site's own artwork |
| `src/assets/oneko.gif`, `src/assets/oneko-dark.gif` | Neko sprite sheet | From [oneko.js](https://github.com/adryd325/oneko.js) by adryd (MIT); the original Neko is by Masayuki Koba |
| `src/assets/buttons/*` (except the site's own, listed above) | 88×31 buttons for other sites and services | Their respective sites and makers |
| `src/assets/tarot/*.webp` | The 78 cards and the Roses & Lilies back of the Rider–Waite–Smith tarot (art by Pamela Colman Smith, devised by A. E. Waite, published by William Rider & Son, 1909), cropped and converted by `scripts/tarot-cards.mjs` | Public domain; scans of a 1909 first printing by Saskia Jansen, from [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Rider-Waite_tarot_deck_(Roses_%26_Lilies)) |
| `src/assets/coin/<id>/*.webp` for `lincoln-cent-1909`, `indian-head-cent-1859`, `buffalo-nickel-1913`, `barber-dime-1892`, `seated-quarter-1873`, `morgan-dollar-1878`, `peace-dollar-1921`, `double-eagle-1907` | Both sides of seven United States coins (1909 Lincoln cent, VDB, by Victor David Brenner; 1859 Indian Head cent by James B. Longacre; 1913 Buffalo nickel by James Earle Fraser; 1892 Barber dime and 1878-CC Morgan dollar by Charles E. Barber and George T. Morgan; 1873 Seated Liberty quarter by Christian Gobrecht; 1921 Peace dollar by Anthony de Francisci; 1907 double eagle by Augustus Saint-Gaudens), cut out and converted by `scripts/coin-images.mjs` | Public domain (US government work, PD-USGov-money); photographs by Jaclyn Nash, National Numismatic Collection, National Museum of American History, public domain as Smithsonian works (PD-USGov-SI), from [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Coins_(NNC)) (each file is linked from About) |
| `src/assets/coin/kangxi-tongbao/*.webp` | Both sides of a Kangxi Tongbao 康熙通寶 cash coin, Qing dynasty (1662–1722), Board of Revenue mint, cut out (rim and square hole) and converted by `scripts/coin-images.mjs` | Public domain (a 17th–18th century coin; the photographs are released into the public domain by Murberget, Länsmuseet Västernorrland), from Wikimedia Commons: [obverse](https://commons.wikimedia.org/wiki/File:Coin._Qing_Dynasty._Kangxi_Tongbao._Bao_Quan._obv.jpg), [reverse](https://commons.wikimedia.org/wiki/File:Coin._Qing_Dynasty._Kangxi_Tongbao._Bao_Quan._rev.jpg) |
| `src/assets/coin/una-and-the-lion-1839/*.webp`, `src/assets/coin/india-mohurs-1835/*.webp` | Both sides of the 1839 £5 “Una and the Lion” (William Wyon) and the 1835 British India two mohurs (William Wyon), cut out and converted by `scripts/coin-images.mjs` | Public domain (designs by William Wyon, died 1851); photographs by Jaclyn Nash, National Numismatic Collection, National Museum of American History, public domain as Smithsonian works (PD-USGov-SI), from [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Coins_(NNC)) |

The Windows, XP, 7, Mac, macOS, BeOS, Palm, Counter-Strike and Steam names and looks belong to their owners; the themes are homages, not affiliated with or endorsed by them.

### Brand marks

The pixel icons in `src/assets/icons/` are generated by `scripts/pixel-icons.mjs` and covered by the code licence, with two exceptions: `lok-computer.png` and `lok-computer.svg` are the site's own logo (reserved, above), and where an icon depicts another service's logo, such as the Bluesky butterfly and the GoToSocial sloth, the mark belongs to its owner.

### Linked, not included

These are fetched from their hosts at runtime and are not in the repository: the Media app's default library (Wikimedia Commons, with each item's credit and licence in `src/apps/media/mediaLibrary.ts`), the photo wallpapers in `src/config/wallpapers.ts` (Unsplash and Are.na), weather from [wttr.in](https://wttr.in), and the guestbook from [guestbooks.meadow.cafe](https://guestbooks.meadow.cafe).

/**
 * The glass theme's lens: real refraction for the floating layer (menu bar,
 * Dock, menus, the launcher, toasts, dialogs, the snap preview).
 *
 * Liquid Glass bends light rather than only scattering it: through the rim of
 * a pane the content beneath is pulled and magnified, its colours split a
 * little, and the edge facing the light catches a highlight, while the middle
 * stays an even frost. A CSS blur alone cannot do that. This builds one SVG
 * filter per glass shape: a displacement map that bends the backdrop inward
 * along a rounded bezel (red/green carry the offset, blue how much of the
 * sharp bend shows over the frost), three displacements for the colour split,
 * and a specular image for the rim light. Each host gets its filter as
 * `--g-lens: url(#…)`, which theme.css reads in `backdrop-filter`, so the lens
 * bends whatever lies under the pane live: windows, icons, the wallpaper.
 *
 * Only Chromium applies an SVG filter as a backdrop-filter; elsewhere the
 * custom property stays unset and the stylesheet keeps its plain frosted glass
 * (and the Dock its WebGL glass). Nothing runs when the visitor asks for
 * reduced transparency.
 */

type Optics = {
  /** How far in from the rim the glass curves, in px. */
  bezel: number;
  /** How far the rim pulls the picture, in px at the very edge. */
  depth: number;
  /** The middle's frost (a Gaussian blur, px). */
  frost: number;
  /** The blur on the bent rim, so the bend reads as glass, not as a smear (px). */
  rimBlur: number;
  /** Colour saturation of what shows through. */
  saturate: number;
  /** Split red and blue apart at the rim, as thick glass does. */
  dispersion: boolean;
  /** Strength of the rim light, 0–1. */
  specular: number;
};

type Surface = {
  selector: string;
  /** The glass is drawn by this pseudo-element; its box is measured instead. */
  pseudo?: '::before';
  /** `bottom`: a strip whose only free edge is the lower one (the menu bar). */
  edges?: 'all' | 'bottom';
  optics: Optics;
};

/** Regular glass: neutral colour, a readable bend at the rim, no colour split (it turns text under the rim into fringes). */
// Its edge is an even hairline drawn in CSS, as a Mac menu's is: no directional rim light, which overlit the corners.
const PANEL: Optics = { bezel: 18, depth: 16, frost: 18, rimBlur: 3, saturate: 1.1, dispersion: false, specular: 0 };

/** Larger glass is thicker: a deeper bezel and a stronger bend, as Apple describes. */
const SURFACES: Surface[] = [
  { selector: '.app-header', pseudo: '::before', edges: 'bottom', optics: { bezel: 9, depth: 9, frost: 7, rimBlur: 0.4, saturate: 1.15, dispersion: false, specular: 0.4 } },
  { selector: '.taskbar-tasks', optics: { bezel: 24, depth: 22, frost: 2.5, rimBlur: 1, saturate: 1.6, dispersion: true, specular: 1 } },
  { selector: '.launcher-panel', optics: { ...PANEL, bezel: 24, depth: 24, frost: 16, saturate: 1.3 } },
  { selector: '.menu-surface', optics: PANEL },
  { selector: '[data-sonner-toast]', optics: PANEL },
  { selector: '.system-dialog', optics: { ...PANEL, bezel: 22, depth: 18, frost: 18 } },
  { selector: '.window-snap-preview', optics: { bezel: 16, depth: 12, frost: 1.5, rimBlur: 0.8, saturate: 1.3, dispersion: false, specular: 0.8 } },
  { selector: '.taskbar-button > span', optics: { bezel: 7, depth: 7, frost: 6, rimBlur: 0.4, saturate: 1.6, dispersion: false, specular: 0.7 } },
];

const SELECTOR = SURFACES.map((surface) => surface.selector).join(',');
const SVG_NS = 'http://www.w3.org/2000/svg';
const PROPERTY = '--g-lens';

/** True where an SVG filter works as a backdrop-filter. */
export const lensSupported = () => {
  if (typeof navigator === 'undefined' || typeof document === 'undefined') return false;
  // The UA string, not userAgentData (secure contexts only); index.html's pre-paint script runs the same test.
  return /\bChrome\/\d/.test(navigator.userAgent);
};

// ── Maps ─────────────────────────────────────────────────────────────────────

type Shape = { width: number; height: number; radius: number; edges: 'all' | 'bottom' };
type Maps = { displacement: string; specular: string };

const smoothstep = (t: number) => t * t * (3 - 2 * t);

/**
 * Paints the displacement and rim-light maps for one shape. Distances come from
 * the rounded rectangle's signed distance field; its gradient is the outward normal.
 */
function paintMaps(shape: Shape, optics: Optics): Maps {
  const { width: w, height: h, radius, edges } = shape;
  const bend = document.createElement('canvas');
  const light = document.createElement('canvas');
  bend.width = light.width = w;
  bend.height = light.height = h;
  const bendCtx = bend.getContext('2d')!;
  const lightCtx = light.getContext('2d')!;
  const bendData = bendCtx.createImageData(w, h);
  const lightData = lightCtx.createImageData(w, h);
  const halfW = w / 2;
  const halfH = h / 2;
  const r = Math.min(radius, halfW, halfH);
  // Light from the upper left; the far rim catches a weaker reflection.
  const lx = -0.55;
  const ly = -0.83;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let inside: number;
      let nx: number;
      let ny: number;
      if (edges === 'bottom') {
        inside = h - py;
        nx = 0;
        ny = 1;
      } else {
        const dx = px - halfW;
        const dy = py - halfH;
        const qx = Math.abs(dx) - (halfW - r);
        const qy = Math.abs(dy) - (halfH - r);
        if (qx > 0 && qy > 0) {
          const length = Math.hypot(qx, qy) || 1;
          inside = r - length;
          nx = (qx / length) * Math.sign(dx);
          ny = (qy / length) * Math.sign(dy);
        } else if (qx > qy) {
          inside = r - qx;
          nx = Math.sign(dx);
          ny = 0;
        } else {
          inside = r - qy;
          nx = 0;
          ny = Math.sign(dy);
        }
      }

      const i = (y * w + x) * 4;
      const t = Math.min(Math.max(inside / optics.bezel, 0), 1);
      // A convex bezel: the bend is strongest at the very edge and gone by the flat middle.
      const pull = (1 - t) ** 2;
      // Sample inward (against the outward normal): the rim magnifies what lies just inside it.
      bendData.data[i] = Math.round(128 - nx * pull * 127);
      bendData.data[i + 1] = Math.round(128 - ny * pull * 127);
      bendData.data[i + 2] = Math.round((1 - smoothstep(t)) * 255);
      bendData.data[i + 3] = 255;

      // Every rim holds some light; the one facing the light most, the far one less.
      const facing = nx * lx + ny * ly;
      const lit = Math.max(facing, 0) ** 1.2 + 0.55 * Math.max(-facing, 0) ** 1.2;
      const line = (0.3 + 0.7 * lit) * Math.max(0, 1 - inside / 1.8);
      const sheen = (0.1 + 0.22 * lit) * (1 - smoothstep(Math.min(inside / (optics.bezel * 0.8), 1)));
      const alpha = edges === 'bottom' ? 0.55 * Math.max(0, 1 - inside / 1.5) : line + sheen * (1 - line);
      lightData.data[i] = lightData.data[i + 1] = lightData.data[i + 2] = 255;
      lightData.data[i + 3] = Math.round(Math.min(alpha * optics.specular, 1) * 255);
    }
  }

  bendCtx.putImageData(bendData, 0, 0);
  lightCtx.putImageData(lightData, 0, 0);
  return { displacement: bend.toDataURL(), specular: light.toDataURL() };
}

// ── Filters ──────────────────────────────────────────────────────────────────

const mapCache = new Map<string, Maps>();
const MAP_CACHE_LIMIT = 48;

function mapsFor(shape: Shape, optics: Optics) {
  const key = `${shape.width}x${shape.height}r${shape.radius}${shape.edges}b${optics.bezel}s${optics.specular}`;
  let maps = mapCache.get(key);
  if (!maps) {
    maps = paintMaps(shape, optics);
    if (mapCache.size >= MAP_CACHE_LIMIT) mapCache.delete(mapCache.keys().next().value!);
    mapCache.set(key, maps);
  }
  return maps;
}

const node = (name: string, attributes: Record<string, string | number>) => {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  return element;
};

/** One channel of a displaced copy: keep `channel` (0 red, 1 green, 2 blue) and alpha. */
const channelOnly = (channel: number) => {
  const rows = [0, 1, 2].map((row) => [0, 1, 2, 3, 4].map((column) => (row === channel && column === row ? 1 : 0)).join(' '));
  return `${rows.join('  ')}  0 0 0 1 0`;
};

function buildFilter(id: string, shape: Shape, optics: Optics) {
  const { width, height } = shape;
  const maps = mapsFor(shape, optics);
  const scale = optics.depth * 2;
  const filter = node('filter', {
    id,
    x: 0,
    y: 0,
    width,
    height,
    filterUnits: 'userSpaceOnUse',
    primitiveUnits: 'userSpaceOnUse',
    'color-interpolation-filters': 'sRGB',
  });
  const image = (href: string, result: string) => node('feImage', { href, x: 0, y: 0, width, height, preserveAspectRatio: 'none', result });
  const displace = (factor: number, result: string) => node('feDisplacementMap', {
    in: 'SourceGraphic',
    in2: 'map',
    scale: scale * factor,
    xChannelSelector: 'R',
    yChannelSelector: 'G',
    result,
  });

  filter.append(image(maps.displacement, 'map'));
  filter.append(node('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: optics.frost, result: 'frost' }));
  if (optics.dispersion) {
    // Red bends a little less than blue: three copies, one channel each, added back together.
    // A few per cent apart, so the split stays a hairline at the very edge.
    filter.append(displace(0.97, 'bentR'), displace(1, 'bentG'), displace(1.03, 'bentB'));
    filter.append(node('feColorMatrix', { in: 'bentR', type: 'matrix', values: channelOnly(0), result: 'onlyR' }));
    filter.append(node('feColorMatrix', { in: 'bentG', type: 'matrix', values: channelOnly(1), result: 'onlyG' }));
    filter.append(node('feColorMatrix', { in: 'bentB', type: 'matrix', values: channelOnly(2), result: 'onlyB' }));
    filter.append(node('feBlend', { in: 'onlyR', in2: 'onlyG', mode: 'screen', result: 'onlyRG' }));
    filter.append(node('feBlend', { in: 'onlyRG', in2: 'onlyB', mode: 'screen', result: 'bent' }));
  } else {
    filter.append(displace(1, 'bent'));
  }
  filter.append(node('feGaussianBlur', { in: 'bent', stdDeviation: optics.rimBlur, result: 'bentSoft' }));
  // The map's blue channel becomes alpha: the sharp bend shows at the rim, the frost in the middle.
  filter.append(node('feColorMatrix', { in: 'map', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0', result: 'rim' }));
  filter.append(node('feComposite', { in: 'bentSoft', in2: 'rim', operator: 'in', result: 'rimBent' }));
  filter.append(node('feComposite', { in: 'rimBent', in2: 'frost', operator: 'over', result: 'glass' }));
  filter.append(node('feColorMatrix', { in: 'glass', type: 'saturate', values: optics.saturate, result: 'vivid' }));
  filter.append(image(maps.specular, 'light'));
  filter.append(node('feComposite', { in: 'light', in2: 'vivid', operator: 'over' }));
  return filter;
}

// ── Menu bar ink ─────────────────────────────────────────────────────────────

/**
 * The menu bar is nearly clear, so its labels follow the picture under it, as on
 * a Mac: white over a dark wallpaper, black over a light one. Reads the top strip
 * of the wallpaper as it is laid out (object-fit: cover) and marks the root with
 * `data-glass-bar="dark" | "light"`. A picture from another origin cannot be read;
 * the bar then keeps the scheme's own ink.
 */
const pictures = new Map<string, Promise<HTMLImageElement | null>>();

/**
 * A copy of the wallpaper a canvas may read: requested with CORS, which the
 * built-in pictures' hosts allow (the page's own <img> is not, so it would taint
 * the canvas). Resolves to null when the server refuses.
 */
function readablePicture(src: string) {
  let picture = pictures.get(src);
  if (!picture) {
    picture = new Promise((resolve) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.decoding = 'async';
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = src;
    });
    pictures.set(src, picture);
  }
  return picture;
}

function barToneOf(image: HTMLImageElement, barHeight: number): 'dark' | 'light' | null {
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;
  if (!image.complete || !image.naturalWidth || !viewW || !viewH) return null;
  const width = 64;
  const height = Math.max(8, Math.round((width * viewH) / viewW));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const drawW = image.naturalWidth * scale;
  const drawH = image.naturalHeight * scale;
  try {
    ctx.drawImage(image, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);
    const rows = Math.max(1, Math.ceil((barHeight / viewH) * height));
    // Against white and black ink, a luminance of 0.18 is where both contrasts match.
    const toneOf = (x: number, w: number) => {
      const { data } = ctx.getImageData(x, 0, w, rows);
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) {
        const [r, g, b] = [data[i], data[i + 1], data[i + 2]].map((v) => {
          const c = v / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
      return sum / (data.length / 4) < 0.18 ? 'dark' : 'light';
    };
    // The labels sit at the two ends: the menus on the left, the status items on the right.
    // When the picture is dark under one and light under the other, no one ink fits: stay frosted.
    const third = Math.round(width / 3);
    const left = toneOf(0, third);
    return left === toneOf(width - third, third) ? left : null;
  } catch {
    return null;
  }
}

// ── Hosts ────────────────────────────────────────────────────────────────────

type Host = { surface: Surface; key: string };

const surfaceOf = (element: Element) => SURFACES.find((surface) => element.matches(surface.selector));

function shapeOf(element: HTMLElement, surface: Surface): Shape | null {
  const style = getComputedStyle(element, surface.pseudo ?? null);
  const width = Math.round(surface.pseudo ? parseFloat(style.width) : element.offsetWidth);
  const height = Math.round(surface.pseudo ? parseFloat(style.height) : element.offsetHeight);
  if (!(width > 2 && height > 2) || width * height > 2_000_000) return null;
  const radius = Math.round(parseFloat(style.borderTopLeftRadius) || 0);
  return { width, height, radius, edges: surface.edges ?? 'all' };
}

/** Starts the lens; returns the function that stops it and takes every filter away. */
export function startLens(): () => void {
  const svg = node('svg', { 'aria-hidden': 'true', width: 0, height: 0 });
  svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none');
  const defs = node('defs', {});
  svg.append(defs);
  document.body.append(svg);

  const hosts = new Map<HTMLElement, Host>();
  const filters = new Map<string, SVGElement>();
  const pending = new Set<HTMLElement>();
  let frame = 0;

  const resize = new ResizeObserver((entries) => {
    for (const entry of entries) pending.add(entry.target as HTMLElement);
    schedule();
  });

  function schedule() {
    if (!frame) frame = requestAnimationFrame(flush);
  }

  function apply(element: HTMLElement) {
    const surface = hosts.get(element)?.surface ?? surfaceOf(element);
    if (!surface) return;
    const shape = shapeOf(element, surface);
    if (!shape) {
      element.style.removeProperty(PROPERTY);
      hosts.set(element, { surface, key: '' });
      return;
    }
    const optics = surface.optics;
    const key = `${shape.width}-${shape.height}-${shape.radius}-${shape.edges}-${SURFACES.indexOf(surface)}`;
    if (hosts.get(element)?.key === key) return;
    const id = `g-lens-${key}`;
    if (!filters.has(id)) {
      const filter = buildFilter(id, shape, optics);
      defs.append(filter);
      filters.set(id, filter);
    }
    element.style.setProperty(PROPERTY, `url(#${id})`);
    hosts.set(element, { surface, key });
  }

  let barKey = '';
  let stopped = false;
  const setTone = (tone: 'dark' | 'light' | null) => {
    if (stopped) return;
    if (tone) document.documentElement.dataset.glassBar = tone;
    else delete document.documentElement.dataset.glassBar;
  };
  function updateBarTone() {
    const image = document.querySelector<HTMLImageElement>('.desktop-wallpaper');
    const bar = document.querySelector<HTMLElement>('.app-header');
    const src = image?.currentSrc || image?.src || '';
    const key = bar && src ? `${src}|${window.innerWidth}x${window.innerHeight}|${bar.offsetHeight}` : '';
    if (key === barKey) return;
    barKey = key;
    if (!bar || !src) {
      setTone(null);
      return;
    }
    void readablePicture(src).then((picture) => {
      if (barKey === key) setTone(picture ? barToneOf(picture, bar.offsetHeight) : null);
    });
  }

  function flush() {
    frame = 0;
    updateBarTone();
    for (const element of document.querySelectorAll<HTMLElement>(SELECTOR)) {
      if (!hosts.has(element)) {
        hosts.set(element, { surface: surfaceOf(element)!, key: '' });
        resize.observe(element);
        pending.add(element);
      }
    }
    for (const element of pending) if (element.isConnected) apply(element);
    pending.clear();

    // Forget hosts that left the page, and the filters no host uses any more.
    const used = new Set<string>();
    for (const [element, host] of hosts) {
      if (!element.isConnected) {
        resize.unobserve(element);
        hosts.delete(element);
      } else if (host.key) {
        used.add(`g-lens-${host.key}`);
      }
    }
    for (const [id, filter] of filters) {
      if (!used.has(id)) {
        filter.remove();
        filters.delete(id);
      }
    }
  }

  const mutations = new MutationObserver(schedule);
  mutations.observe(document.body, { childList: true, subtree: true });
  // The menu bar's strip grows with the safe area; the window's size moves every full-width host.
  window.addEventListener('resize', schedule);
  document.documentElement.dataset.glassLens = '';
  schedule();
  // Windows may now pass under the Dock: let the desktop fit them to the taller layer.
  window.dispatchEvent(new Event('resize'));

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    mutations.disconnect();
    resize.disconnect();
    window.removeEventListener('resize', schedule);
    for (const element of hosts.keys()) element.style.removeProperty(PROPERTY);
    delete document.documentElement.dataset.glassLens;
    delete document.documentElement.dataset.glassBar;
    svg.remove();
    // The layer stops above the Dock again: bring any window resting under it back up.
    window.dispatchEvent(new Event('resize'));
  };
}

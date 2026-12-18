/**
 * PROTOTYPE (branch glass-svg-dock): glass whose bend is an SVG filter in `backdrop-filter`.
 * Chromium's compositor bends the live page behind it, so nothing is pictured and nothing goes
 * stale. The filter is written the moment the box has a size (a layout effect, before the first
 * paint), so the bend is there with the glass, not a beat after it. Safari and Firefox do not take
 * an SVG filter there: they get the frost and the lit rim.
 */
import { forwardRef, useId, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type Ref } from 'react';

const BENDS = typeof navigator !== 'undefined' && /Chrome\/|Chromium\//.test(navigator.userAgent) && !/Edge\//.test(navigator.userAgent);

/** How far the rim throws what is behind it, and how much further green and blue go than red. */
const BEND = Number((typeof localStorage !== 'undefined' && localStorage.getItem('lok.glassBend')) || -22);
const SPREAD = 2;

/**
 * The displacement map of a rounded box: red falls left to right and blue top to bottom, and a
 * soft neutral grey over the middle leaves everything but the rim where it is.
 */
function mapOf(width: number, height: number, radius: number) {
  const rim = Math.min(10, Math.min(width, height) * 0.25);
  const inner = Math.max(0, radius - rim);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`
    + '<defs>'
    + '<linearGradient id="r" x1="100%" y1="0%" x2="0%" y2="0%"><stop offset="0%" stop-color="#000"/><stop offset="100%" stop-color="red"/></linearGradient>'
    + '<linearGradient id="b" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#000"/><stop offset="100%" stop-color="blue"/></linearGradient>'
    + '</defs>'
    + `<rect width="${width}" height="${height}" fill="#000"/>`
    + `<rect width="${width}" height="${height}" rx="${radius}" fill="url(#r)"/>`
    + `<rect width="${width}" height="${height}" rx="${radius}" fill="url(#b)" style="mix-blend-mode:difference"/>`
    + `<rect x="${rim}" y="${rim}" width="${Math.max(0, width - rim * 2)}" height="${Math.max(0, height - rim * 2)}" rx="${inner}" fill="hsl(0 0% 50%)" style="filter:blur(${(rim * 0.6).toFixed(1)}px)"/>`
    + '</svg>';
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const ONLY = {
  r: '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0',
  g: '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0',
  b: '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0',
} as const;

export const LiveGlass = forwardRef(function LiveGlass(
  { className = '', style, children, ...rest }: HTMLAttributes<HTMLDivElement>,
  outer: Ref<HTMLDivElement>,
) {
  const id = `live-glass-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const own = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<{ width: number; height: number; radius: number } | null>(null);

  useLayoutEffect(() => {
    const element = own.current;
    if (!element || !BENDS) return;
    const read = () => {
      const width = Math.round(element.offsetWidth);
      const height = Math.round(element.offsetHeight);
      if (!width || !height) return;
      const radius = Math.min(parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, width / 2, height / 2);
      setBox((was) => (was && was.width === width && was.height === height && was.radius === radius ? was : { width, height, radius }));
    };
    read();
    const sizes = new ResizeObserver(read);
    sizes.observe(element);
    return () => sizes.disconnect();
  }, []);

  const filter = box ? `blur(var(--lg-blur, 2px)) url(#${id}) saturate(1.5)` : 'blur(var(--lg-blur, 2px)) saturate(1.5)';
  return (
    <div
      {...rest}
      ref={(node) => {
        own.current = node;
        if (typeof outer === 'function') outer(node);
        else if (outer) outer.current = node;
      }}
      className={`live-glass ${className}`}
      data-bends={box ? '' : undefined}
      style={{ ...style, backdropFilter: filter, WebkitBackdropFilter: filter } as CSSProperties}
    >
      {box && (
        <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }}>
          <filter id={id} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
            <feImage href={mapOf(box.width, box.height, box.radius)} x="0" y="0" width={box.width} height={box.height} preserveAspectRatio="none" result="map" />
            {(['r', 'g', 'b'] as const).map((channel, index) => (
              <FragmentPair key={channel} channel={channel} scale={BEND - SPREAD * index} />
            ))}
            <feBlend in="r" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b" mode="screen" />
          </filter>
        </svg>
      )}
      {children}
    </div>
  );
});

function FragmentPair({ channel, scale }: { channel: 'r' | 'g' | 'b'; scale: number }) {
  return (
    <>
      <feDisplacementMap in="SourceGraphic" in2="map" scale={scale} xChannelSelector="R" yChannelSelector="B" result={`d${channel}`} />
      <feColorMatrix in={`d${channel}`} type="matrix" values={ONLY[channel]} result={channel} />
    </>
  );
}

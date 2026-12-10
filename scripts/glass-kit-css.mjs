#!/usr/bin/env node
/**
 * Builds src/themes/glass/kit.css: the Tailwind CSS v4 utilities that Liquid Glass UI's
 * components (vendored verbatim in src/themes/glass/liquid-glass/) are written for.
 *
 * lok itself runs Tailwind v3, which cannot produce about two hundred of the kit's classes
 * and gives another two hundred a different meaning (v4 moves things with the separate
 * `translate` and `scale` properties, which the kit animates). So the kit's classes are
 * compiled here with v4 and confined to the kit's own elements with `@scope (.lg-kit)`:
 * the wrapper every kit component in lok sits in. Nothing the kit renders leaves it in the
 * DOM: UI SDK opens menus, selects, popovers and dialogs in the top layer but in place, and
 * the toaster portals only into its own region. `dark:` follows lok's `.dark` on <html>, not
 * the system setting. The rules are unlayered so lok's v3
 * utilities of the same name cannot win over them inside the kit; outside it lok's v3
 * meaning holds. @property and @keyframes stay global, the theme variables stay on :root.
 *
 * Run `bun run glass:css` after changing the kit or the kit classes in src/themes/glass/.
 * src/themes/glass/kit.test.ts fails while the stamp below is out of date.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import postcss from 'postcss';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GLASS = join(ROOT, 'src/themes/glass');
const OUT = join(GLASS, 'kit.css');
export const SCOPE_ROOTS = '.lg-kit';

/** The files whose classes kit.css holds: the kit and lok's glass components (not the stylesheets). */
export function kitSources() {
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.(tsx?|jsx?)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) files.push(path);
    }
  };
  walk(GLASS);
  return files.sort();
}

export function sourceStamp() {
  const hash = createHash('sha256');
  for (const file of kitSources()) hash.update(relative(ROOT, file)).update('\0').update(readFileSync(file)).update('\0');
  return hash.digest('hex').slice(0, 16);
}

function compile() {
  const dir = mkdtempSync(join(tmpdir(), 'lok-glass-kit-'));
  try {
    const input = join(dir, 'in.css');
    const output = join(dir, 'out.css');
    const sources = kitSources().map((file) => `@source "${file}";`).join('\n');
    // Tailwind v4 sits under its CLI; lok's own `tailwindcss` is v3.
    const v4 = join(ROOT, 'node_modules/@tailwindcss/cli/node_modules/tailwindcss');
    writeFileSync(input, `@import "${v4}/theme.css" layer(theme);\n@import "${v4}/utilities.css" layer(utilities);\n@custom-variant dark (&:where(.dark, .dark *));\n@source not "${ROOT}";\n${sources}\n`);
    const cli = join(ROOT, 'node_modules/@tailwindcss/cli/dist/index.mjs');
    execFileSync(process.execPath, [cli, '-i', input, '-o', output], { cwd: dir, stdio: ['ignore', 'ignore', 'inherit'] });
    return readFileSync(output, 'utf8');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * v4 moves and scales with the `translate`, `scale` and `rotate` properties; lok's v3 build has
 * utilities of the same names that write `transform` instead, and both would apply (a
 * `scale-90` would scale twice). Inside the kit those classes reset `transform` first; a v4
 * `transform` utility on the same element comes later in the scope and still wins.
 */
function transformResets(layer) {
  const resets = [];
  layer.walkRules((rule) => {
    let moves = false;
    rule.walkDecls(/^(translate|scale|rotate)$/, () => { moves = true; });
    if (!moves) return;
    const reset = postcss.rule({ selector: rule.selector });
    reset.append({ prop: 'transform', value: 'none' });
    // Keep the conditions the rule sits in (a media query, a hover guard).
    let wrapped = reset;
    for (let parent = rule.parent; parent && parent !== layer; parent = parent.parent) {
      if (parent.type === 'atrule') wrapped = postcss.atRule({ name: parent.name, params: parent.params }).append(wrapped);
      else if (parent.type === 'rule') wrapped = postcss.rule({ selector: parent.selector }).append(wrapped);
    }
    resets.push(wrapped);
  });
  return resets;
}

function rewrite(css) {
  const root = postcss.parse(css);
  const scoped = postcss.atRule({ name: 'scope', params: `(${SCOPE_ROOTS})` });
  root.walkAtRules('layer', (layer) => {
    if (layer.params === 'utilities') {
      scoped.append(transformResets(layer));
      scoped.append(layer.nodes.map((node) => node.clone()));
      layer.remove();
    } else if (layer.nodes) {
      layer.replaceWith(layer.nodes.map((node) => node.clone()));
    } else {
      layer.remove();
    }
  });
  // The theme block is written for `:root, :host`; lok has no shadow roots.
  root.walkRules((rule) => {
    if (rule.selector === ':root, :host') rule.selector = ':root';
  });
  root.append(scoped);
  // v4's internal variables (and their global @property registrations) get their own prefix, so
  // they can never meet lok's Tailwind v3 variables of the same names.
  return root.toString().replace(/--tw-/g, '--lgtw-');
}

export function readStamp() {
  return /stamp: ([0-9a-f]+)/.exec(readFileSync(OUT, 'utf8'))?.[1];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const css = rewrite(compile());
  const stamp = sourceStamp();
  const header = `/* Generated by scripts/glass-kit-css.mjs from Liquid Glass UI (MIT) and lok's glass components. Do not edit.\n * stamp: ${stamp}\n */\n`;
  writeFileSync(OUT, header + css.trim() + '\n');
  console.log(`${relative(ROOT, OUT)}: ${(Buffer.byteLength(css) / 1024).toFixed(1)} KB, stamp ${stamp}`);
}

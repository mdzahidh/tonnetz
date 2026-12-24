// F63: one type scale. Every HTML text size names one of the seven sizes (--fs-caption … --fs-title); a raw size is
// allowed only where the text is drawn in an SVG (a rule that sets `fill`), whose units are the drawing's.
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

const FILES = ['src/view', 'src/book', 'src/book/figures'].flatMap(d => readdirSync(d).filter(f => f.endsWith('.css')).map(f => `${d}/${f}`));
const SIZES = ['caption', 'small', 'ui', 'body', 'read', 'heading', 'title'];

describe('the type scale (F63)', () => {
  it('defines seven sizes, smallest 11px', () => {
    const css = readFileSync('src/view/style.css', 'utf8');
    const px = SIZES.map(n => Number(css.match(new RegExp(`--fs-${n}: ([0-9.]+)px`))?.[1]));
    expect(px.every(Number.isFinite)).toBe(true);
    expect(px[0]).toBe(11);
    expect([...px].sort((a, b) => a - b)).toEqual(px);
  });
  it('the panel’s headings step down (F121)', () => {
    const css = readFileSync('src/view/style.css', 'utf8'), px = (sel: string) => { const rule = css.match(new RegExp(`(?:^|\\n)${sel.replace(/\./g, '\\.')} \\{([^}]*)\\}`))![1];
      const n = rule.match(/font-size: var\(--(fs-[a-z]+)\)/)![1]; return Number(css.match(new RegExp(`--${n}: ([0-9.]+)px`))![1]); };
    const steps = ['.phead h2', '.panel .phalf', '.psec h3', '.khd'].map(px);
    expect(steps.every((v, i) => !i || v < steps[i - 1])).toBe(true);
    expect(px('.csec .shead')).toBe(steps[3]);
  });
  it('every HTML text size uses one of them', () => {
    const raw: string[] = [];
    for (const f of FILES) for (const m of readFileSync(f, 'utf8').matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
      if (m[2].includes('fill:')) continue;
      for (const d of m[2].matchAll(/font-size:\s*([^;}]+)/g)) {
        const v = d[1].trim();
        if (/^var\(--(fs-[a-z]+)\)$/.test(v) || /em$|%$|^inherit$/.test(v)) continue;
        raw.push(`${f}: ${m[1].trim().slice(-50)} { font-size: ${v} }`);
      }
    }
    expect(raw).toEqual([]);
  });
  it('every scrollbar in the app is the one slim style (F62): a pill on a thin line, no other scrollbar styled', () => {
    const css = readFileSync('src/view/style.css', 'utf8');
    expect(css).toMatch(/body \*::-webkit-scrollbar-thumb \{[^}]*border-radius/);
    expect(css).toMatch(/body \*::-webkit-scrollbar-track \{[^}]*linear-gradient/);
    // only the book's panes, which draw their own bar at their left, hide the browser's
    const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const others = [...bare.matchAll(/([^{}\n]*)::-webkit-scrollbar[\w-]*[^{]*\{/g)].map(m => m[1].trim())
      .filter(sel => !/^@supports/.test(sel) && !/^(body \*|\.kb-slim)$/.test(sel.split(',').pop()!.trim()));
    expect(others).toEqual([]);
  });
  it('what is dragged is never selected, in Safari too, which knows only the prefixed name (F104)', () => {
    const bad = FILES.flatMap(f => [...readFileSync(f, 'utf8').matchAll(/([^{}]*)\{([^{}]*)\}/g)]
      .filter(m => /(^|[^-])user-select:/.test(m[2]) !== /-webkit-user-select:/.test(m[2])).map(m => `${f}: ${m[1].trim().slice(-50)}`));
    expect(bad).toEqual([]);
  });
});

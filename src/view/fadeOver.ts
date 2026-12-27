// A map drawn over by another (a new key, F34, F39; the way to the circle of fifths, F23): the old drawing stays where it
// stood on the plane, over the new one, and fades out. Only its opacity changes: nothing is drawn afresh.
import type { MapLayers } from './mapView';

export const FADE_MS = 420;
// a map going out is a picture only: nothing in it takes a click, and it answers to none of the map's names
// (a chord, a note), so whatever looks for the map's parts finds the new map's alone
export function inert(root: SVGGElement, plane = false) {
  root.setAttribute('pointer-events', 'none'); root.setAttribute('aria-hidden', 'true');
  const h = root.querySelector<SVGGElement>('g.halo'); if (h && !plane) h.style.display = 'none';   // (one plane: the new map's, where it has one)
  for (const el of root.querySelectorAll('[class], [data-n], [tabindex], [role]')) {
    el.removeAttribute('class'); el.removeAttribute('data-n'); el.removeAttribute('tabindex'); el.removeAttribute('role');
  }
  root.removeAttribute('class');
}
/** `prev` over what the svg now shows, moved by `by` (map units), fading out; `plane`: the plane past it fades with it */
export function fadeOver(svg: SVGSVGElement, { root, defs }: MapLayers, by?: [number, number], plane = false) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  inert(root, plane);
  if (by) root.setAttribute('transform', `translate(${by.join(' ')})`);
  svg.append(defs, root);
  root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: 'ease-out' }).onfinish = () => { root.remove(); defs.remove(); };
}

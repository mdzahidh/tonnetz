/** The page's styles, in. Safari runs the page's code before a style sheet that comes late; what the start then measures is of an
 *  unstyled page (the room for the panel came out as wide as the window, and the Composer beside it had none). A sheet that never
 *  comes holds the start up by `most` ms, no longer. In development the styles are in the code: nothing to wait for. */
export const styled = (most = 4000): Promise<unknown> => Promise.all([...document.querySelectorAll<HTMLLinkElement>('link[rel=stylesheet]')].filter(l => !l.sheet)
  .map(l => new Promise<void>(ok => { const go = () => ok(); l.addEventListener('load', go, { once: true }); l.addEventListener('error', go, { once: true }); setTimeout(go, most); })));

// The models do not change while the app runs (SAY-11, ARCH D9): what they hold is frozen, to the last note, so whoever asks, in whatever order, gets the same
// answer. Code that tried to change it would stop with an error there and then, not quietly give everyone else another scale.
/** a table, or an answer kept for next time, made unchangeable, and everything in it */
export function fixed<T>(x: T): T {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) { Object.freeze(x); Object.values(x).forEach(fixed); }
  return x;
}

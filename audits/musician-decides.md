# The G12 audit: the musician decides

2026-12-26, before v0.2. Read by a fresh reviewer who had not written the code, from the code and the text snapshots;
each finding was then traced again before it was fixed. The question (GOALS, *Principles that follow from G12*): does
anything change without the user, does an offer come without its reason, is a default hidden, and is what is seen what is
played, added and kept?

## Fixed

| ID | Sev | What happened | Now |
|---|---|---|---|
| G12-1 | High | A song kept from before a link came back in the link's meter: bars of four beats became bars of three, and the copy was gone | The meter comes back with it |
| G12-2 | Medium | A look at the Blues view left the Key view in the blues' key, its mode lost | The Key view's home waits, and comes back, mode and all |
| G12-3 | Medium | A copied Key address opened as a blues for someone who last used the Blues view | The address says when it is a Blues one; without that it is the Key view |
| G12-4a | Medium | The circle of fifths, and a press on the view already open, took away the chords chosen | They come back on the circle and off it; the press does nothing |
| G12-5 | Medium | Only the neck's own add button kept the shape drawn; from the Chord box, the map or the Composer's menu the chord got its usual one | A chord drawn in one shape is added in that shape, from anywhere. With several drawn, the neck's button is dim and says why |
| G12-6 | Medium | "Where it can go next, the strongest first" stood over lists in another order | The claim is gone; the order is not changed |
| G12-7 | Medium | A progression played in the panel is heard voice by voice, while the neck shows whole shapes | The play button's tip says so |

## Waiting for Zahid

| ID | Sev | Question | Recommended |
|---|---|---|---|
| G12-4b | Medium | Choosing another key takes away a chord picked on the map, but keeps one that was typed. Which should hold for both? | Keep it: the chord is the user's, and seeing it in the new key is the point of changing key |
| G12-8 | Low | After the Composer plays, the chord chosen is one of the song's, not the one chosen before | Leave it: one chord is chosen at a time, the same everywhere (DO-15) |
| G12-9 | Low | "Common chords to play next" does not say what its order is | Say it once the order has been checked in every key |

## Found sound

The Composer's edits, undo and redo; links and the user's own song; meter, resize and level; the Composer's sound against
the shape on the neck; the offers of the smoothest and the easiest shape; every default has a control in sight; no text
calls an option the best or the right one to choose.

## Not checked

Whether each "commonest" order is right, key by key; the book beyond a search for commanding words; two windows open at once.

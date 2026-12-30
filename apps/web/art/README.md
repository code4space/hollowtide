# Art kit

Every creature is a small sculpture in code. The kit renders it as shaded pixel art, so the front, the back and every frame match.

- `npm run art` builds every picture of the game into `public`. With ids it builds only those creatures or people. `--life` builds only the life sheets, `--lanes=3` limits the threads: `npm run art -- brinepup --life`.
- Each other folder has its own `build.ts`, for example `node art/scenes/build.ts battle/kiln`.
- A Sleeper is far larger and has sheets of its own: `docs/SLEEPERS.md`.
- `node art/preview.ts out.png creatures/tide brinepup` draws a review sheet from one file: card art, icon, then front idle, wind-up, strike, hurt, back idle, back strike. `--life` draws the life sheet, `--skin` and `--wear` dress it.

## Space

`x` is the creature's side, `y` is up, `z` is forward. The ground is `y = 0`. A typical creature is about 2 units tall and looks towards `+z`. The front view turns it 34 degrees to its right, the back view shows it from behind.

## Tools (`kit/rig.ts`)

| Call | Makes |
|---|---|
| `ball`, `limb`, `tube`, `cone`, `box`, `ring` | solid volumes |
| `plate` | a flat outline: fins, wings, leaves, ears, crests |
| `soft(radius, ...)` | melts the parts inside into one skin |
| `both(...)` | builds a part twice, mirrored |
| `at({ pos, rot, scale }, ...)` | moves everything inside |
| `eye` | drawn eyes: round, bold, angry, calm, sleepy, sly, dot, glow, hollow |
| `line` | drawn mouths, scars and seams |
| `paint(color, look, mark)` | a surface with six tones. `look`: gloss, glow, grain, contrast. `mark` returns another paint for patterns, from local coordinates: -1 to 1 on balls and boxes, `y` from 0 to 1 along limbs, plain units on plates |

`Pose` values are 0 when still. `wave(p, amount, delay)` loops cleanly over the idle animation. `p.wind`, `p.strike`, `p.cast` and `p.hurt` go to 1 in those frames. The kit already breathes, leans and squashes the whole body, so only add what makes the creature special: a wing beat, a snapping claw, a flaring crest.

## Sheet layout

96 by 96 pixels a frame, 12 columns, 2 rows (front, back). Columns: idle 0 to 5, blink 6, wind-up 7, strike 8 and 9, cast 10, hurt 11.

`life.png` has the same rows and 14 columns: walk 0 to 3, asleep 4 and 5, eating 6 and 7, joy 8 and 9, sad 10, resting 11, a move of its own 12 and 13.

## Life poses (`kit/living.ts`)

They come by themselves. The kit finds the legs, bends the space around them and around the neck, and never pulls parts apart. If a pose would leave the frame, that act becomes gentler for this creature.

- `gait` on a creature says how it gets about: `step` (legs in turn), `hop` (both at once) or `drift` (feet stay as they are). The table `MANNERS` does it for sculptures that do not say so.
- `life: { stride, nod }` makes steps longer or the bow of the head smaller. A stiff robe wants `nod: 0.3`.
- `life: { nod: 0 }` leaves the head alone. Take it for long parts near the head (looms, horns, canopies, rockets) and bow yourself with `p.sleep`, `p.eat`, `p.sad` and `p.joy`.
- `p.walk`, `p.sleep`, `p.eat`, `p.joy`, `p.sad`, `p.rest` and `p.special` are there for creatures that want to add something: wings that open, a lamp that goes out.
- Walk frames: 0 the leg reaches forward, 1 it carries, 2 it pushes off, 3 it swings through the air.

## Style

- One clear idea per creature. The silhouette alone should name it.
- Three or four materials. One accent colour that glows or contrasts.
- Eyes carry the mood. Put them on the head surface, facing out, big on the young and narrower on the grown.
- Evolutions keep the idea and change the shape, not only the size or the colour.
- `size` fills the frame: 0.78 to 0.85 for young, 0.9 to 0.95 for middle, 1 for final forms.

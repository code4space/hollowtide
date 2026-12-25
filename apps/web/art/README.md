# Art kit

Every creature is a small sculpture in code. The kit renders it as shaded pixel art, so the front, the back and every frame match.

- `npm run art` builds every picture of the game into `public`. With ids it builds only those creatures or people.
- Each other folder has its own `build.ts`, for example `node art/scenes/build.ts battle/kiln`.
- `node art/preview.ts out.png creatures/tide brinepup` draws a review sheet from one file: card art, icon, then front idle, wind-up, strike, hurt, back idle, back strike.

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

## Style

- One clear idea per creature. The silhouette alone should name it.
- Three or four materials. One accent colour that glows or contrasts.
- Eyes carry the mood. Put them on the head surface, facing out, big on the young and narrower on the grown.
- Evolutions keep the idea and change the shape, not only the size or the colour.
- `size` fills the frame: 0.78 to 0.85 for young, 0.9 to 0.95 for middle, 1 for final forms.

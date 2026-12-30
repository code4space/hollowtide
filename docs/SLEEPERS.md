# Bringing a Sleeper onto the stage

For whoever draws the next one. The rules of a fight are done: `apps/api/src/content/sleepers/<id>.ts` says what a Sleeper does, `apps/api/src/engine/sleepers/<id>.ts` how it works, and `docs/DEEP_WATER.md` why. Your part is everything a player sees and hears.

Harrowhull is the example for all of it. Every path below exists for it, so open it next to this page.

## What is yours, and what the frame does by itself

| The frame (`features/battle/boss/`) does this for everybody | You bring this |
| --- | --- |
| Boss bar with name, Guard, health, gates, ghost, barrier, preview of your hit | |
| Phase name, what lies on it (Evasion, a barrier, Marked), the one line to know now, the gauge with its label | |
| Its own next move, in the colour of its danger. A blow that is raised takes that place | |
| Tell sign: what, on whom, when, what helps, how far the answer has come | One picture for each raised move |
| "Guard" lights up in the deck when the marked one can still guard | `guards: true` on that tell |
| Marks over the team, on the Sleeper, on a place in the turn strip | Better pictures than a floating sign, if you like |
| The rule and the notes, opened from the bar | |
| Parts: chips, plates, buttons, coming and going (`away`, `arrive`), and how long a felled one is gone (`backIn`) | A figure for each part |
| Layout for wide screens, phones, tablets, phones on their side | Where it stands, how high its face is |
| Touch, mouse, arrow keys, screen reader | The box a finger may press |
| Order and length of the great moments, name cards, skipping, camera, shaking | Poses, times and sounds of each step |
| Song grows with the phase, waits until it wakes, stops when it sinks. The air of the sea floor under it | A song with three layers |
| A stage of its own for the companion of a first win, then the numbers. After a defeat the reason, what was learned, and whether levels were it | Your sleeping picture (used behind the result) |

Do not touch the shared files of ordinary fights. If the frame lacks a hook, add a small optional field to `SleeperShow` in `boss/types.ts` and leave Harrowhull as it is.

## The files of one Sleeper

`<id>` is the id of the server: `axolullaby`, `fugurnace`, `tempesteel`, `horologgerhead`.

| File | What is in it | Add it to |
| --- | --- | --- |
| `apps/web/art/sleepers/<id>/index.ts` (and as many beside it as you need) | `SleeperArt`: giants, faces, pictures | `art/sleepers/index.ts` |
| `apps/web/src/features/battle/boss/<id>/index.ts` | `SleeperShow`: the one definition of the fight | `boss/registry.ts` |
| `boss/<id>/scene.ts` | Layers of the arena | used by `index.ts` |
| `boss/<id>/sketches.ts` | What flies when it strikes, one for each move | `boss/sketches.ts` |
| `boss/<id>/sheets.json` | Written by the build, never by hand | used by `index.ts` |
| `boss/<id>/<Name>Props.tsx`, `.css` | Things on the stage that are no figure (optional) | `Props` in `index.ts` |
| `src/audio/sounds/sleepers/<id>.ts` | Its sounds | `sounds/sleepers/index.ts`, names in `audio/names.ts` |
| `src/audio/voices/forms/sleepers.ts` | Its voice | `SLEEPER_FORMS` in `audio/names.ts` |
| `src/audio/score/<id>.ts` | Its song | `score/index.ts`, `TRACKS` in `audio/names.ts` |

The build writes pictures to `apps/web/public/sleepers/<id>/` and faces to `public/creatures/<sprite>/`. Commit them with your code.

Nothing breaks while you are not there yet: without an entry in the registry the fight runs in the plain arena, with the whole boss bar on top.

## 1. The sculpture

`art/sleepers/giant.ts` has the types, `art/sleepers/kit.ts` the helpers (curves, limbs with suckers, curling ends), `art/kit` everything else. A figure is a function that puts solids into a `Rig` and may return spots.

```ts
{ name: 'deck', width: 304, height: 232, zoom: 30, centerX: 152, baseline: 212, lamps: [MOON, lantern], frames: { idle0: (k) => { ... } } }
```

- **`zoom: 30`, always.** That keeps a pixel as large as everybody else's. A Sleeper is large because it has more pixels, never because it is scaled up.
- **Size.** Lead: 280 to 320 wide, 220 to 240 high. A part: up to 192 by 208. `centerX` and `baseline` are the feet, in pixels of one frame. Leave room for the widest pose, a cut limb is seen at once.
- **View.** Front only, slightly from above. The default `turn` is right for all of them.
- **Light.** `MOON` from behind on the right for everybody, plus one lamp of your own that tells the phase (a lantern, the water, molten glass).
- **Spots.** `return { spots: { eye0: [x, y, z], grip: [x, y, z] } }` in units of the sculpture. The build turns them into pixels in `sheets.json`. `eye0`, `eye1` are where pupils are drawn. A held friend hangs at whatever spot you name.
- **`finish`.** A last hand on the picture itself, before it goes to the sheet: real see-through glass, for instance.
- **`front`.** What is drawn here again goes to `<sheet>-front.png` and lies in front of a held friend. Only frames that need it.

### Frames of the lead

One sheet for each look. Harrowhull has `deck`, `bare` and `lit` for the phases, and `end`. Use the same frame names in all sheets of the phases, so poses need no cases.

| Frames | How many | For |
| --- | --- | --- |
| `idle0..7` | 8 | Breathing. The first and the last meet |
| `blink` | 1 | Every few seconds, and lying asleep before the fight |
| `rear`, `lunge` | 1 each | Winding up and striking |
| `swell`, `burst` | 1 each | A second kind of attack |
| `roar0..1`, `dig0..1` | 2 each | Its name comes up. The great blow is on its way |
| `hurt`, `daze0..1` | 1 and 2 | Taking a hit. Broken, wide open. It stays on the ground through a change of phase |
| `settle0..4`, `sleep0..3` on `end` | 5 and 4 | Lying down, then breathing in its sleep |

A part: `idle`, one loop for "raised", one for "open" (broken), one still for each wind-up and each strike, `hurt`, `sinking`, `down`.

The names are yours. Only `idle` and `hurt` must exist as **poses**: every giant falls back on `idle`, and `hurt` is shown for a hit while it stands idle.

### Faces and pictures

`faces` makes `icon.png` (48) and `portrait.png` (144) for the lead and **every part**, for the turn strip, the chips, the sheet and the Almanac. `sprite` is the name of the species in small letters without spaces (`glassbubble`). `pictures` are flat canvases for the arena and for props.

The Almanac shows all of it on 96 by 96 pixels, in colour and in pencil. `figure` renders both from your lead with the `build` of its first face, so give that one its pupils. On its own page the giant itself lies in the picture, larger than the frame.

### Build and look

```
cd apps/web
node art/sleepers/build.ts <id>                 all of it, some minutes
node art/sleepers/build.ts <id>/deck            one sheet
node art/sleepers/build.ts <id>/faces           icons and portraits
node art/sleepers/build.ts <id>/figure          all of it, small, for the Almanac
node art/sleepers/build.ts <id>/pictures        arena and props
```

## 2. The show

Everything about the fight is one `SleeperShow` (`boss/types.ts`). All numbers are creature pixels, x to the right, y down, measured from the feet of the lead.

| Field | Meaning |
| --- | --- |
| `id`, `track`, `sheets` | Its id, its song, and the imported `sheets.json` |
| `figures` | The lead first, then its parts **in the order of the server** (`parts` in the content file) |
| `stands.wide` | `share` of the stage width for its feet, `lift` above the lower edge |
| `stands.narrow` | On phones and tablets: `share` of the width, `sink` below the heads of the team, `face`: how much room its face needs above its feet, `span` (optional): how much of its width must stay on the screen. The team shrinks until that fits |
| `stands.resting` | Pixels to the right at its resting place in `/deep`, for whoever is not in the middle of its sheet (optional) |
| `scene` | `feet`: the line in your pictures the lead stands on. `level: true` counts from the top of the screen, so the ground stays under those feet on tall ones too (your sky then needs to reach further up). `layers(phase, battle?)`, `floor(phase)`: a colour for whatever is below. A layer may change with the battle, such as a sky for each round, but must also work without it. `sky(phase)` (optional): a colour for whatever is above, the picture then stays under its feet on phones too |
| `moves` | One entry for **every** move in the content file |
| `tells` | One entry for every move with a `tell`, and for an `omen` if you want a picture for it |
| `moments` | Entrance, greeting, phases, end, gloating |
| `holds` | Who hangs where, or null. Only for a Sleeper that takes hold of somebody |
| `Props` | A component for everything on the stage that is no figure |
| `draws` | Marks your `Props` show themselves, so no sign hangs there as well |
| `hears` | Sounds for when its own rule or its marks change, or none. Gets the fight before and after (optional). They go with the event that changed it |
| `follows` | `(before, event, after) => after`, called after every event. For what only the stage has to remember: where the bubble of Fugurnace was while its splinters fly. Never for gauge, headline or marks, the server sends those itself the moment they change (event `stage`) |
| `beats` | Your own frames for one event, or null for the usual ones. `boss.act` and `boss.share` in a frame tell your `Props` and your overlay what is going on |
| `hushed` | The song stops for as long as this is true |

### Figures

```ts
{ kind: 'giant', sheet, poses, rest, at, box, root?, foot?, eyes?, lights?, overlay? }
{ kind: 'standin', at }
```

- `sheet(look)` picks the sheet. `look` has `battle`, `unit`, `phase`, `wide`, `asleep`. Must work for every phase with `asleep` true and false, because all sheets are loaded before the fight.
- `poses` are named rows of frames: `{ steps: ['roar0', 'roar1'], ms: 110 }` loops, with `once: true` the last frame stays.
- `rest(look)` is the pose between two blows. Everything that lasts belongs here: raised (`isRaised(unit)`), broken (`unit.broken`), in the clouds, swollen, asleep.
- `at(look)` is where it stands beside the lead's usual spot. It may depend on phase, `broken` and `wide`. It moves there by itself. `{ around: unitId, by? }` stands right around one of the team, and in front of it. Its plate then rests on the plate of that friend.
- `box` is what a finger can press, from its own feet: `[x, y, w, h]`. At least 44 pixels must stay free of the team and of other parts, the layout test checks that.
- `root`: where it leaves the ground, for its plate. `foot`: a picture that hides that place.
- `eyes`: size of the slit, how far it wanders, which colours count as an eye. It looks at whoever acts, or at whoever it has marked. `glint` puts a point of light in them.
- `lights`: glass that burns or not, by the rule of the fight. Name the spots in the sculpture (`lamp0`), draw them dark, and say which burn. The frame paints the flame and the shine.
- `visits`: `{ comes, falls }`, one step each, for a part that is called and broken in the middle of a fight. The second pose is the lead's. Without it the part comes up like any other.
- `overlay`: something drawn into every picture while it runs, such as the hands on Horologgerhead's dial. `state` says what it shows, `step` when a new picture is due, `draw` paints it. With reduced motion it is told that its state has lasted forever.
- A **stand-in** is drawn from the ordinary sheets in the ordinary size. For Axolullaby's Borrowed Dream, whose `sprite` comes with the event `arrive`.

### Never hide its eyes

On phones and tablets the notice and the sign of a raised blow share one slot right below the boss bar, `SLOT` in `boss/layout.ts` high. The frame puts the eyes of the lead below that slot, in every phase. It knows them from the spots `eye0` and `eye1` of your sheets, so **every `idle` frame of every sheet needs them**. Without them it falls back on `stands.narrow.face`.

Arms and other parts are small tiles beside the bar there, a raised one turns red. An answer ("what helps") fits in the slot up to about 110 signs. Longer ones belong into the notes. A phone on its side has no slot: there the sign is a low strip above the heads of the team.

### Never hide the numbers

The plates of the team lie at `z-index: 1050`. Whatever stays for longer than one blow (a wave that waits, heavy lids, rain) belongs below that. Only the blow itself may cover them. `node tools/deep/clear.ts` opens every arena at seven sizes and names what lies over a plate at rest.

### Outside of a fight

The Undertow (`features/deep`) shows your Sleeper in its cave, on its own page and behind the end of a fight. It takes the show and a battle nobody fights (`calmLook` in `boss/calm.ts`): no marks, no intents, no gauge, one unit for each part. `sheet`, `rest` and `eyes.slit` must get along with that, for all three phases, awake and asleep. The cave is 340 by 248 with the ground at 214. What is wider is cut off at the rock, which looks right for limbs and wrong for a face.

### Moves

```ts
anchorDrop: { poses: ['lift', 'drop', 'drop'], ms: [260, 240], lead: ['rear', 'roar', 'idle'], sounds: { strike: 'harrowAnchorFalls' } }
```

Three poses: winding up, striking, and while the numbers come up. `ms` are the first two. Ordinary moves stay under 700 ms together, the great one under 1700: a fight has ten to sixteen rounds. `lead` is what the lead does while one of its parts strikes. Shaking comes with the damage, and with an answer. `sounds` replace the usual ones, and the score of an ultimate.

Its ultimate is staged here and in `Props`, not in `fx/show/scenes`.

### Sketches

Poses are only half of a blow. `boss/<id>/sketches.ts` draws the other half: planks, ink, dust. One for every move that is no ultimate, on the canvas of all effects (`fx/show/kit.ts`, set pieces in `fx/show/pieces.ts`, examples in `fx/show/sketches`). `s.me` is whoever strikes, `s.target` the target, `s.foes` your team. Seconds, not milliseconds. Over after 1.1 seconds at most, and what hits should hit after about 0.22 seconds, together with the number. No sketch is played when the blow was answered.

A move that is a skill of somebody else ("Say It Back: Pot of the Day") carries the id of that skill and plays that sketch by itself.

### Telling

```ts
tells: { anchorDrop: { picture: 'anchor', sound: 'harrowAnchorUp', answered: 'harrowAnchorSticks', guards: true } }
```

Pictures so far: `anchor`, `bolt`, `lamp`, `bubble`, `hand`, `wave`, `clock`, `breath` (`public/icons/sleeper`, drawn in `art/icons/sets/sleeper.ts`). For a new one add it there and to `SleeperSign` in `lib/art.ts`. Without a `sound` it is `sleeperTell`, without `answered` it is `sleeperAnswered`.

An answer worth more than one beat goes into `moments.answered`, see below.

Words come from the server: `tell.text`, `tell.stopped` and `answer` in the content file.

### What the server tells the stage

| From the server | Shown by the frame | Your chance |
| --- | --- | --- |
| `marks` with `unit` of the team | A sign over their head | `Props` and `draws`: an anchor that hangs lower every turn |
| `marks` with `unit` of the lead, or none | A sign beside the notice in the boss bar | A `rest` or a sheet that depends on it (lamps on the gills) |
| `marks` with `place` | A bolt on that place of the turn strip | A flash over whoever has that turn |
| `next` | "Next: Tail Snap", or "Next: raises Good Night" | |
| `row` | A place for each move in a row, with its kind if the notice names it (`boss/row.ts`) | |
| `gauge` with `label` | A meter in the boss bar | A body that swells: `sheet` or `rest` by `battle.boss.gauge` |
| `ghost` | A pale part of the health bar | |
| `omen` without a raised move | The same tell sign, counted in rounds | An entry in `tells` under the id of that move |
| `arrive` | The part comes up, with its new name and face | Where it stands |
| `rewind` | Everybody has their old health, the fallen stand up again | A sketch of time going back, if you like |
| `answered`, also outside of its own turn | "Answered!" with your sound | |
| `held` on a friend | Hangs at your spot | `holds` |

### Moments

A moment is a row of steps: `{ poses: ['roar', 'raised', 'grope'], ms: 1700, sound, cry, shake, zoom, card: true }`. Poses in the order of `figures`, an empty one stays as it is.

| Moment | Steps | Longest | What the frame adds |
| --- | --- | --- | --- |
| `entrance` | 3 to 5, exactly one with `card` | 5.0 s | The team walks in before it. Only the first time in this browser |
| `greeting` | 1 or 2, exactly one with `card` | 1.8 s | Every time after that |
| `phases[2]`, `phases[3]` | `[gathers, turns]` | 2.8 s together | The sheet changes between the two, with a flash and the name of the phase |
| `answered.<move>` | Any number | Your choice | For an answer worth a scene (optional). "Answered!" comes with the last step, `frame.boss.step` tells your `Props` which one is on. The same row plays when its Guard breaks while that move is raised |
| `end` | `[sinks, sleeps]` | about 4.5 s | It reels first. Then the last words of the server |
| `gloats` | 1 | about 1 s | Before the verdict, when the team is down |

`cry` is its own voice (`sleepy`, `attack`, `grow` and so on), `sound` a sound from the bank. Both may be in one step.

## 3. Sound

There are no files. `apps/web/src/audio` composes everything.

**Sounds.** Add your names to `audio/names.ts` (a list like `HARROW_SOUNDS`, spread into `SLEEPER_SOUNDS`) and one recipe for each to `sounds/sleepers/<id>.ts`. Begin every name with a short form of your Sleeper. What you need: it stirs, it roars, one for each phase that begins, one for each blow it raises, what happens if nobody answers, what happens if somebody does, it goes back to sleep. `giant()` and `under()` in `sounds/sleepers/shared.ts` give you the size: `under` lies below 60 Hz with its octave above, so that small speakers have something too. Put `relief()` into everything that means "answered": the same three notes for all five.

**Voice.** One entry in `voices/forms/sleepers.ts` (Harrowhull has every field you need), with `bottom: 34`, because all others are cut off at 125 Hz. Parts have no voice.

**Song.** `score/<id>.ts`, 40 to 90 seconds, at least two sections, in the notation of `engine/notation.ts`. It states the tide motif in one voice (`motif: { voice, guise: 'tide' }`). Voices with nothing play from the start, `danger: true` join in phase 2 and whenever the team is in trouble, `storm: true` join in phase 3. The song must work with one layer, with two and with all three. Aim for 2 dB from layer to layer, so nothing drowns the fight.

```
node art/listening/export.ts <track>                        a wav to listen to
node art/listening/look.ts out.png sounds <first letters>   sounds as pictures
```

## 4. The theatre

A whole fight by the rules of the server, without a server or an account. Start Vite, then open

```
/tools/deep/index.html?id=<id>&phase=2&tell=<move>&team=Buccanotter,Cairnlet,Dewmote&depth=1&seed=5&level=30&twist=<id>&fallen&lying&open
```

Everything but `id` may be left out. `phase` jumps through the gate, `tell` waits until that move is raised, `fallen` lays two friends down with a captain who can call one back, `lying` finds it Broken and one hit before its next phase, `open` plays the entrance (`localStorage.clear()` for the long one). In the console: `deep.smart()` plays one good turn, `deep.next('<event or move>')` plays the next turn that brings it (also `phase`, `answered`, `end`, `lost`), `deep.until('<move>')` waits until it is raised. After the end you see the result page. `&dream=cairnlet` stands in for a Familiar that has no pictures yet, and `&noshare` shows a defeat whose reason has no share of the damage.

Pictures and films, with the web server running:

```
node tools/deep/shoot.ts out.png "id=<id>&phase=2" phone shot
COLUMNS=4 SHARE=0.33 node tools/deep/shoot.ts out.png "id=<id>" wide rest next:<move> "see:used <Name of the move>" film:1100:8
```

`film:<milliseconds>:<pictures>` puts them side by side. Sizes: `wide`, `full`, `tablet`, `phone`, `flat`. `WEB_URL` if your port is another one, `CALM=1` for reduced motion.

### In the real game

`apps/api/scripts/seed.ts` makes players who are already there (in the throwaway database of `npm run dev`):

```
cd apps/api
node ../../node_modules/tsx/dist/cli.mjs scripts/seed.ts scenes <password> diver      has settled things, flies a flag, one is restless
node ../../node_modules/tsx/dist/cli.mjs scripts/seed.ts scenes <password> paddler    has just finished the first island
```

Look at `/deep`, at `/deep/<id>`, and at the end of a fight there. The door under a finished island uses `portrait.png`. The flag of your Sleeper is there already (`art/deep/flags.ts`, a plain and a gilded one). Change it if your beast turned out differently, then `node art/deep/build.ts flag`.

## 5. Tests are your list

As soon as your show is in `boss/registry.ts`, `boss/tests/shows.test.ts` checks it: a figure for each part, every sheet with the size it claims, every pose with its frames, a staging for every move, a sign for every tell, a sketch for every blow, moments that are not too long, a song with three layers, icons, portraits, arena pictures, and whether it can be drawn outside of a fight. `boss/tests/layout.test.ts` looks for its eyes below the sign on every small screen. `fx/show/sketches/sketches.test.ts` counts the moves of all five that have no sketch yet, and the audio tests listen to every sound, song and voice (loudness, length, silence at the end, too alike).

```
node ../../node_modules/vitest/vitest.mjs run --maxWorkers=3 src/features/battle/boss src/audio
```

Not checked, so look for yourself: whether the numbers stay readable, whether the buttons stay free on a phone, whether it is frightening.

## 6. Notes on the four

- **Axolullaby.** Parts: Borrowed Dream (from phase 2, a stand-in that wears the sprite of one of yours). Lamps on the gills light up with `gauge` ("Pairs lit"), so three or four sheets, or lamps as `Props` at spots of the sculpture. Its own mark is `lamp`, `bubble` on the dream says which skill it will say back.
- **Fugurnace.** Part: Glass Bubble (only when blown). It is a giant with a sheet of its own and `at: () => ({ around: friend })`, the friend is the unit with the mark `bubble`. Breathing in is `gauge` ("Until it bursts"): let the body grow in steps of its sheet, not by scaling. Bright inside when it is soft, dark when it is shut.
- **Tempesteel.** No parts. In phases 2 and 3 it is in the clouds unless `unit.broken`: use `at` for the height and `rest` for the pose, and keep `box` within reach of a finger. The bolt on the turn strip is there. The lightning itself is the move `lightning`, whose target may be the eel.
- **Horologgerhead.** No parts. `ghost`, `gauge` ("Strokes") and the omen are drawn by the frame. The hands of its shell are the place to show the same number: spots for the middle of the dial, hands as `Props`. "Turn Back" needs a sketch, it is the moment everybody remembers.

## 7. What Harrowhull taught

- Work on the outline first. Look at the sheet in one flat colour at half size. If it is not a beast then, detail will not help.
- The body needs a calm face and restless limbs. Everything moving at once looks small.
- Raise things high and slowly, let them fall in 240 ms. Weight is the difference between the two.
- Darker than the sky, or lighter than the ground, never the same as either. The moon behind Harrowhull is there for that reason.
- Give each phase one large change (the deck gone, the water back), not five small ones.
- Things in front of the boss belong to the numbers. Keep the middle of the lead free for them.
- On a phone the face is what counts. Set `stands.narrow.face` until the eyes are in sight under the bar, then look at 375 by 812 and at 812 by 375.
- Transform and opacity only. Sheets are drawn a few times a second on their own canvas, that costs nothing. Filters and shadows on something this large do.

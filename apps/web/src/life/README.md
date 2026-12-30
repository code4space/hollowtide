# Life

Everything that makes a Familiar move. The core has no React and no pictures in it: the same seed gives the same story, so it can be tested frame by frame.

| File | Does |
|---|---|
| `acts.ts` | every act as data: frames, smooth body curves, posture, call, sign, recovery |
| `temper.ts` | who it is, and how likely each act is here and now |
| `chooser.ts` | weighted pick, never the same twice in a row |
| `reactions.ts` | what `react(kind)` looks like for each nature |
| `gait.ts` | hop, trot, glide, heavy. Feet follow the way covered, wings follow the clock |
| `living.ts` | `Living`: one creature in time |
| `walker.ts`, `pack.ts` | `Walker`, `Follower`, `Pack`: creatures with a place in the world |
| `sheets.ts`, `portrayal.ts` | pictures, dress, painting |
| `ticker.ts` | the one clock of a page |
| `Familiar.tsx` | the React component |
| `who.ts`, `staged.ts` | who a `CreatureView` or `UnitView` is, and the held poses of a fight |

## On a page

```tsx
<Familiar form={creature.species.sprite} {...whoIs(creature)} scene={{ place: 'page', hour }} react={{ kind: 'loved', key: visit }} />
```

- Its box is `--sprite-size` wide, one frame of 96 pixels. Leaps and signs reach beyond the box.
- A new `react.key` plays the reaction once more. `hold="sleep"` goes on with one act.
- `scene` takes `place` (`standing, walking, friend, player, battle, result, page`), `hour`, `tired`, `friendLow`, `outcome`.
- `whoIs(creature)` gives `seed, nature, mood, rank, look, temperament`, `whoFights(unit)` the same for a fighter. Pass them one by one if you have to.
- Leave `nature` out for wild ones. It is guessed from the habits of the form.
- Reduced motion is handled: no leaps and no steps, but breath, blinks, looks and rest.

## Sounds

Acts call `onCall(call)`. Without it the call goes to the one listener of the page:

```ts
listen(({ form, call, pan, own }) => audio.voice(form, call, { pan, own }))
```

## On a canvas

```ts
const living = new Living({ form, seed, nature, mood, rank }, { onCall, onSign, scene: { place: 'standing' } })
const { sheets, giveBack } = borrow(form, look)
living.step(dt)
placeBody(ctx, living.shown, x, y)   // after ctx.save()
sheets.paint(ctx, living.shown.frame, living.shown.back, -48, -sheets.feet)
```

`react(kind)` plays a whole answer, `perform(...acts)` a list, `hold(act)` one without end, `face(side, back)` turns it. `living.busy` is true while it does what it was asked. Always call `giveBack()` when the scene closes. `src/stage/performer.ts` does all of this for the scenes built on `useStage`: `step(dt)`, `settle()`, `draw(ctx, x, y)`.

## A scene to walk in

A `Follower` is a `Living` with a place in the world. A `Pack` is everybody who walks with the same leader.

```ts
const pack = new Pack()
for (const creature of team) {
  const form = creature.species.sprite
  const living = new Living({ form, ...whoIs(creature) }, { scene: { place: 'standing' }, onCall, onSign })
  pack.add(new Follower(living, form, creature.id, x, y))
}

pack.step(dt, { land, spots, wonder }, { x, y, side, moving, speed })   // the player leads
for (const { living, x, y, z } of pack.members) {
  ctx.save()
  placeBody(ctx, living.shown, x, y - z)
  sheets.paint(ctx, living.shown.frame, living.shown.back, -48, -sheets.feet)
  ctx.restore()
}
```

`x, y` are the feet, `z` the height above the ground. Depth `y` counts double, as in every scene of the game. Sort by `y` yourself.

### The world

- `land` says where one can stand: `{ solids, isFree(x, y), near(x, y), route(from, to) }`. `near` gives the closest free point, `route` the corners of the way or `null`. Bring your own for a crooked shore, or take `landOf({ left, right, back, front, solids })` for a rectangle. Shy ones hide next to the `solids`.
- `spots` are places to do something: `{ id, x, y, acts: ['inspect', 'nibble'], side?, back?, stays? }`. One creature at a time, and curious ones go most. Pass only those that suit the hour.
- `wonder` is something they all look up at, a star or a lantern.
- `speed` of the leader, in pixels a second, keeps slow ones from falling behind. Without it a heavy one runs at its own 59.

### What they do by themselves

| Nature | Keeps |
|---|---|
| affectionate | close behind |
| playful | near, and runs a lot |
| protective | just ahead |
| mischievous | far ahead |
| curious | near, but off to the spots |
| shy | at a distance, next to something to hide behind |
| sleepy | last, and asleep when you stand still |

They make room for each other, get up before they leave, and only `canFly(form)` flies.

### What you ask of them

| Call | Does |
|---|---|
| `one.react(kind)` | the answer to a treat, a greeting, a fright. It moves too: off with the present, back a few steps, or up to you |
| `one.held = true` | stays and looks at the leader while somebody cares for it. Set it back to `false` afterwards |
| `one.visit(land, spot)` | sends it somewhere. With `stays` it goes on there until `react`, `held` or another `visit` |
| `one.errand` | `follow`, `spot` or `goal`, to see what it is up to |
| `one.living.be({ mood, rank })` | keeps up with the server |
| `one.living.set({ hour, tired })` | night falls, a long day |
| `one.living.calm = true` | reduced motion |
| `one.x = x; one.y = y; one.stop()` | puts it elsewhere, out of sight only |

Reactions are listed in `REACTIONS`. The outcomes of care (`loved, liked, bored, shy, disliked`) have the same names there.

Somebody without a leader, a passer-by or a stranger, is a `Walker`: `goTo(land, [x, y], 'walk' | 'run' | 'fly')` is `false` if there is no way, then `leapTo(x, y, z)`, `stop()`, `lookAt({ x })` and `step(dt, others)`.

### Pictures

`borrow(form, look)` once for each creature, `giveBack()` when it leaves. A new look needs a new `borrow`. Set `living.height = sheets.height` once `sheets.loaded` is done, so its steps fit its legs. If the light of the scene dyes them, start from `sheets.strip()`, as `hub/scene/kinSheets.ts` does.

`onSign(sign, living)` tells when a heart or a note should rise. `Particles.mark(sign, x, y)` of the harbour takes them all, or draw one with `drawSign` of `signs.ts`.

## Adding an act

Add it to `ACTS`, give it a weight in `temper.ts` or a place in `reactions.ts`, and run `npx vitest run src/life`. Curves have to end where they began. Mark it `calm` if it is quiet enough for reduced motion.

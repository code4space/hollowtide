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

```ts
const pack = new Pack()
pack.add(new Follower(living, form, id, x, y))
pack.step(dt, { ground, spots }, { x, y, side, moving })   // the player leads
for (const one of pack.members) draw(one.living.shown, one.x, one.y - one.z)
```

- `ground` is a `Ground` (edges and solids, see `ground.ts`). Depth `y` counts double.
- `spots` are places to do something: `{ id, x, y, acts: ['inspect', 'nibble'], side?, back? }`. One at a time, curious ones go most.
- Distance by nature: affectionate close behind, playful near and running, protective just ahead, mischievous far ahead, curious away to the spots, shy at a distance and behind solids, sleepy last and asleep when you stand still.
- `follower.react(kind)` also moves it: off with a present, back a few steps, or up to you.
- `Walker` alone has `goTo(ground, [x, y], 'walk' | 'run' | 'fly')`, `leapTo(x, y, z)`, `stop()`, `lookAt()`. Only `canFly(form)` flies, others run.

## Adding an act

Add it to `ACTS`, give it a weight in `temper.ts` or a place in `reactions.ts`, and run `npx vitest run src/life`. Curves have to end where they began. Mark it `calm` if it is quiet enough for reduced motion.

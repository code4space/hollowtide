# Architecture

A monorepo with two apps and one shared package. `apps/api` is one Node process: Express for the API, Postgres for storage. `apps/web` is the browser game. `packages/contracts` holds the types both sides speak, as declarations only, so nothing has to be built or copied. TypeScript throughout.

```
src/contracts   request validation
src/content     roster, elements, skills, conditions, islands, bosses, economy numbers
src/engine      battle rules, no database or network
src/economy     the ledger, the only code that changes a balance
src/modules     auth, admin, player, roster, bond, guide, gacha, battle, adventure, journal, tower, duel, friends
src/live        who is connected, and the stream that reaches them
src/http        errors and middleware
```

## Decisions

**The client sends intents, never results.** Unknown fields are rejected, so a request cannot declare damage, odds or rewards.

**One battle engine.** It is a pure function of state, action and seed. The simulator and duels use the same code.

**Every balance change is a ledger row with a unique key.** A repeated reward inserts nothing and pays nothing. Balances cannot go below zero.

**One lock per player.** Each write locks the player row first, so parallel requests queue.

**Battle luck is drawn after the action arrives.** One seed for the whole battle could be worked out from the enemies shown, which revealed every later critical hit and miss.

**Battles are stored after every action.** `version` rejects stale or repeated actions, and a restart resumes the exact state.

**Islands are data.** A place, its story, foes, odds and rewards sit in `src/content/islands`. A new island is a new file, and tests check that its links, odds and exits are valid. Boss rules are code, because each one changes how the engine plays.

**An expedition is one row.** `expeditions` holds the position and team health, with one active row per player enforced by the database. `island_progress` holds what stays: cleared places, discovered places and completion. A battle links to its expedition, and both settle in the same transaction.

**Responses list their fields.** The battle view once spread the stored row, which sent the luck state and enemy internals to the browser. A test now compares the response with the contract.

**The roster is code.** `src/content/roster.ts` holds all ninety driftkin and the five Warden beasts. A creature's stats come from its tier and role, so one creature cannot be stronger by accident. Its `source` says how it joins: met in the wild, a hidden branch of an evolution, or a mission. Draws, starters, islands and the Spire only pick from the wild ones, so a Familiar with a story of its own can never turn up by luck. Its artwork is found by its lower case name. Nothing is fetched from outside at build time or during play.

**Skills are data, effects are code.** A skill lists its effects (hit, status, condition, heal, barrier and so on). `src/engine/effects` holds one handler for each kind, and a handler can both do its effect and tell the AI what it is worth. A new skill made of known effects needs no engine and no AI work.

**A kit belongs to a family, not to a role.** `src/content/kits` has one file per element. A kit gives a family its knack, its signature with the clause the last form adds, and its trait. The element skill comes from the element table, so it changes when an evolution changes the elements. Traits are rules the engine asks about (`dealsMore`, `healsWounded` and so on), never a check for a name.

**Weather and reactions are tables.** `src/content/weather.ts` and `reactions.ts` describe them, `src/engine/weather.ts` and `strike.ts` apply them. The forecast runs the real hit rules without luck, so the preview and the result cannot drift apart.

**Hints before a fight come from the rules of the fight.** `GET /roster/scout?team&looks&foes&rule` answers what the team does together, what it should worry about, and what up to 48 others would change in each of its places, through the same `teamBonuses` and `setUpOf` the battle calls. `GET /roster/suggestion` weighs whole teams the same way. The browser holds no copy of those rules, so a hint cannot promise what the battle does not do.

**One screen chooses every team.** `<Crew>` in `features/roster/crew` is the team, the shelves and the dossier. A page keeps the team with `useLineup` and says what is special about its place: who waits there, how many must go, who cannot come. `<CrewSheet>` is the same over another page. Whom the player looks at lives outside React (`gaze.ts`), so only the dossier follows the pointer and ninety portraits stay still. Portraits out of sight are not drawn at all.

**Creatures remember.** After each won or lost fight `src/modules/battle/memory.ts` adds what a creature did (knockouts, healing, foes poisoned, wins in a weather) to the `memories` column of its row, in the transaction that settles the battle. An evolution path is a list of needs that read those memories, items and progress. A new path is one entry in `src/content/evolutions.ts`.

**Affinity belongs to the creature row.** Points, what counted today, what was learned and what it wears sit on `creatures`, so a bond survives an evolution and two of one kind have two bonds. `src/content/natures.ts` holds the seven natures, `src/content/companions` one entry for each family. `POST /roster/:id/care` takes the act, and the server answers with the reaction, the points and what opened. Mood is worked out from the clock, the last battle and the nature, never stored. No rank touches a stat.

**One table opens the game.** `src/content/journey.ts` lists the steps of the guide and the feature each one opens. Every route is mapped to a feature, and one middleware answers `403 feature_locked` until it is open. A test walks the router and fails for a route without an entry. Steps are measured from what the player has done, so nothing can be skipped or lost, and an open feature never closes. `npm run skip-guide -w apps/api -- <name>` opens everything for an account while testing.

**Things to find are data too.** `src/content/finds.ts` says where a letter or a bell lies and who is close enough to be shown it. A goal can give a Familiar, and the claim that pays it uses the same unique key as every other reward.

**The server decides what a player may know.** Paths, needs, stories and secrets are sent as a hint, as a known need or as a met one. The name and picture of a form nobody has seen never leave the server, so reading the network traffic spoils nothing.

**Boss rules are hooks.** `src/engine/bosses.ts` runs at fixed points of a round and keeps its own small counter state. The browser gets the text and the countdown, never the internals.

**Travel rules are part of an expedition.** `src/modules/adventure/travel.ts` turns an island's rule (fog, heat, wind, seals) into open paths, shut paths with a reason, and a gauge. The move request goes through the same function, so the map and the server cannot disagree. In the fog the browser gets an id and a position for unseen places, nothing else.

**Missions read counters.** Services add to `counters` in the same transaction as the act itself. Goals only read them, so a new goal needs no new tracking code in the battle or the gacha. The journal reads one snapshot, and a claim checks it again under the player lock.

**Tower floors come from the week.** Theme, enemies and boss of a floor are derived from the season id and the floor number, so nothing is stored and everyone meets the same floors. Boon offers are rolled once and stored with the run, so reloading cannot change them. The weekly record is written in the transaction that settles the battle.

**Bots are the regression test for balance.** `scripts/bots` plays over HTTP like a person: starter, draws, evolution, missions, islands, arena, tower. It reports win rates, rounds, income by source and growth, and fails loudly on leaked fields, spoilers or balances that do not match the ledger.

**Sessions.** A 15-minute access token stays in memory. The refresh token is an httpOnly cookie, stored hashed and rotated on use. Reusing an old one ends every session in its family. Ten seconds of grace covers two open tabs. The trade-off: a thief using a stolen token inside those seconds gets a session that lasts until logout. Refresh and logout lock the player row, so neither can outrun the other.

**Login limits.** 20 auth requests a minute per address, 10 wrong passwords a minute per name and address, and 50 a minute or 200 an hour per name from everywhere. The middle one used to count per name only, so a stranger could lock a player out by guessing wrong on purpose. Recovery counts apart from login, so filling up one leaves the other open. One address can open 20 accounts an hour.

**A session has an epoch.** Every access token carries the number of its player's epoch, and every request compares it. A new password, a recovery, a block or "sign out everywhere" raises it, so all tokens end at that moment and not fifteen minutes later. Actions on the account compare it once more under the player lock, because a request may have waited there while its session ended.

**Passwords and codes are Argon2id**, from Node itself, 19 MB and two passes. Older bcrypt hashes are replaced at the next login. A wrong name costs the same time as a wrong password. Recovery codes are hashed the same way and shown once.

**The office is a second front door.** Administrators are rows of their own table, with their own sessions, cookie and routes under `/api/admin`. A player's token means nothing there, and no request can turn a player into an administrator: the first owner comes from the command line of the server (`src/cli/admin.ts`). `src/modules/admin/permissions.ts` says what a role may do, every route names its permission, and a test walks the router and tries each one as a stranger, a player and every role.

**A deed and its record are one step.** `act()` in `src/modules/admin/act.ts` locks the player, does the change and writes the line in one transaction, then tells the player over the live stream. The request brings its own id, so a click that was sent twice counts once. Triggers in the database refuse to change or delete a line.

**The office uses the rules of the game.** Currencies go through the ledger, Familiars through the same tables the roster reads, and what a running fight or journey depends on is refused while it runs. A reset keeps a copy of every row first, and bringing it back never touches the password, the status or the sessions.

**Missions need a fight.** Giving up a battle counts for nothing, and walking old places counts only after a won fight on that expedition. Otherwise goals could be filled without playing.

**Finished battles are thrown away.** `src/db/tidy.ts` runs hourly and deletes battles and expeditions that ended over an hour ago, and expired sessions. Everything they earned is already in the ledger, counters and progress tables.

**Duels are pushed over a plain HTTP stream.** `GET /api/live` stays open and carries server-sent events. The browser reads it with `fetch`, so the token stays in a header. Intents are ordinary POST requests with the same checks as a normal battle. A WebSocket would have added a dependency and a second way to sign in, and turns are slow enough not to need one. The stream ends with its access token, and the browser opens a new one.

**A duel lives in the database, its timers in memory.** Every step is saved with a `version` before anyone hears of it. `src/modules/duel/room.ts` holds the turn clocks, absences and the queue. On start it loads the open duels again, gives everyone 60 seconds to return, and goes on. The queue is lost in a restart, and players search again.

**Each player gets their own view.** `battleView` hides the commands, the ultimate and the unused skills of an opponent who is a person. Seeds never leave the server, and luck is drawn again before each action. A test searches everything both players received for secrets.

**The clock is the server's.** Durations are sent as milliseconds left, so a wrong clock on a phone changes nothing. A late timer checks the deadline again under the row lock, so it can never take a turn that was already played.

**Duel prizes have one key per opponent and day.** Even if every other rule failed, the ledger would refuse to pay the same pair twice. Rating and prizes settle in the transaction that ends the duel, with both players locked in a fixed order.

**At home on a server.** Caddy serves the pages and passes `/api` on, so there is one origin and no CORS. How it is installed, updated and backed up is in [DEPLOYMENT.md](DEPLOYMENT.md).

**One process.** Presence, timers and the queue are in memory, so duels need exactly one server process. A second one would not know who is connected to the first, and both would run the same clocks. Before scaling out, presence and events need a shared channel (Postgres `listen/notify` or Redis), and each open duel needs one owner.

**Known and accepted.** Spire floors can be worked out from the public source, because they depend only on the week. Everyone gets the same floors and can retry them all week, so knowing them early gives little.

## The client

**The office is loaded only at `/admin`.** `features/admin` has its own store and its own API slice, so nothing of it reaches a player's page. It shares the look of the game (`src/ui`, `src/styles`), its class names begin with `adm-`.

`apps/web`. React, RTK Query for server data, one Redux slice for settings and one for battle playback.

**Battle playback is a timeline.** The server sends events. `timeline.ts` turns them into beats, and the stage plays them. Skipping jumps to the last beat, so an animation can never change or block a result.

**Three layers of keyboard control.** `src/input` moves the focus with arrows or WASD on every screen, by position and not by order in the page. Screens add shortcuts with `useShortcuts`, which also puts them on the `?` sheet and as small key caps on the buttons, and say what Escape does with `useBack`. Keys are left alone in text fields and whenever Ctrl, Alt or Meta is held. Inside `data-reader`, up and down read a long text to its end before the focus leaves it. A shortcut only answers in the dialog its hook was called in, so hooks of a sheet belong inside the `Modal`.

**Places are one canvas.** Home, the glade and the title paint scenery, light and creatures on a single canvas with whole pixels, and stop while the tab is hidden. Buttons and text stay normal HTML above it, so focus, screen readers and touch work as everywhere else.

**Style names belong to one screen.** Every stylesheet is loaded once and stays, so two screens using the same class would restyle each other. `src/styles/scope.test.ts` fails when a class or an animation name is claimed twice.

**One clock for every motion.** `styles/tokens.css` names the times: `--motion-press` 80 ms for a finger, `fast` 120 for a touch, `panel` 180 for what slides in, `page` 220 for a change of place, `med`, `long` and `slow` for gestures, `stagger` between siblings. `styles/motion.css` holds the shared moves: `rise` (set `--from`), `fade`, `hop` as an answer, and `beckon`, which only ever means that something waits here. Loops count in seconds. `styles/motion.test.ts` lists the folders that follow the clock and fails on a millisecond of their own. Between pages a swell crosses the new page (`app/Swell.tsx`), which can already be used below it. Calm motion turns all of it off.

**Drills are real fights with a fixed course.** `content/drills` writes a lesson as a list of beats: pages, a task, the moves that are lit, a reason for every wrong one, and what to say afterwards. `engine/drills` plays it with the normal engine, only the luck is fixed and the foes follow a plan. Anything that is not asked for is answered with `409 drill_step` and the reason, and spends nothing. The numbers in a result come from playing the same turn again with another move. The view tells the page which moves are lit, never which one is right. Where a step is about reading a plate (`unaided`), the forecast stays empty until the answer was right.

**The free turns of a drill have one goal.** `content/drills/goals` says when it is met, what a missed chance is worth, and what to say then. `engine/drills` counts: after two misses the task names the move, after three it is asked like any other step. The foe the goal needs stays up until then, and after a long patience the lesson lets go by itself.

**What a shield would leave is played, not estimated.** `engine/shelter.ts` plays Guard, and every command that protects, on a copy and asks the foes for their signs again. The view sends the answer as `shelter`, and the page only shows it while that card is chosen.

**The page only shows what a drill asks.** `features/practice/drill` lies beside the battle and reaches into it in two places: a `gate` for the cards (`features/battle/deck/gate.ts`), and a strip above them. The reason for a wrong answer lies on the line above the cards, where it covers nothing it could speak of. It finds what to light by `data-card`, `data-unit-button` and `data-guide`. Bots, the smoke run and the end-to-end tests play drills the same way a player does: by trying what is lit (`scripts/asks.ts`, `e2e/drill.ts`).

**A search is told, not decided, on the page.** The server answers first. Then a `Director` in `features/gacha/show` turns the answer into a script: seconds for every colour, shape, leap and sound. Picture, sounds and words read the same clock, so they cannot drift apart, and tests turn that clock by hand. Requests live in a `Visit` outside the page. Leaving, reloading or losing an answer never repeats a payment, and what the player has not seen yet is told when they return. A throw names the number of refusals it counts on, so a repeated one is turned down. Whoever joins has a script of its own in `features/gacha/join`: a `JoinScript` holds the moments, one `Picture` for each idea paints them on the canvas of the glade, and the plate waits until the script says so. Between entrances the guests belong to the life engine: `scene/Company.ts` only says where each stands and what it should feel.

**Art is code.** Sprites, scenes and icons are drawn by scripts in `art/` and written to `public/` with `npm run art`. A creature is a rig of parts with idle, attack, cast, hurt and faint poses, exported as one sheet. A palette change is one edit, and there are no source files to lose.

**One engine moves every creature.** `apps/web/src/life` decides what a Familiar does next from its nature, mood, rank and place, never the same act twice in a row, and blends one pose into the next. The Cove, the harbour, the glade, battles, results and every page draw from it, so a shy one is shy everywhere. The core knows no React and no pictures, the same seed gives the same story, and tests walk through it frame by frame. A creature only moves while somebody can see it. Its [README](../apps/web/src/life/README.md) shows how to use it.

**Life has its own sheet.** `life.png` holds walking, sleeping, eating, joy, sorrow, rest and the signature move, fourteen frames from the front and fourteen from the back. It is a second file, because a sheet is zoomed until every frame fits, and more frames would have shrunk the art of the battle. It is loaded when a creature comes to life, not before.

**An outfit is sculpted, not tinted.** `art/outfits` gives each family one skin and one accessory. Both are parts of the rig, so a hat bends with the head and hides behind an ear. `skin/` and `wear/` hold the finished sheets, and a creature with both draws them on top of each other.

**The guide is data on the server and a layer on the page.** The server says which step a player is on and what is open. `features/guide` shows it over whatever screen is there, points at anything marked with `data-guide`, and keeps quiet while a scene calls `useHush`. A page that asks for something still closed gets a 403, and the browser tests fail when that happens.

**A battle is played back, never guessed.** The server returns events. `features/battle` turns them into moments with a length, and each moment moves four things: a body (`stage/staging.ts`), a picture (`fx/show`), a sound (`score.ts`) and the numbers. A skill has a sketch, an ultimate a scene. Both are functions of the time since they began, drawn on one canvas in whole pixels, so speed, skipping and tests need nothing special. `tools/theatre` plays any of them on the real stage without a server.

**A rehearsal is a real fight nobody keeps.** `GET /roster/:id/rehearsal?skill=` lets the engine play one move against a dummy team and returns its events. The page of a Familiar shows them on the battle stage, so what is shown can never differ from what is played.

**An approach is drawn, judged and rolled on the server.** The rings are stored with the encounter when the bait is taken. The browser draws them and sends the times it was touched. A repeated answer returns the first result.

**Music is code.** `src/audio` holds 21 tracks as notes and instruments. A worker renders them on the player's device, so the soundtrack, every effect and every voice together cost about 103 KB to download. Music, effects and surroundings have separate volumes.

**A sound follows the picture's clock, not one of its own.** A screen that shows something over time asks `useOwnSounds` for its sounds: a skip cuts them, leaving ends them, and only a theme rings on. Loops like the wheel of the mill are led by the same step that moves the painting. What only one part of the game needs is rendered when `usePart` says that its screen has opened. Tests hear all of it through `test/heard.ts`, which writes down names and times.

**A voice is a description.** `src/audio/voices` gives each creature a throat: a wave, a pitch, a contour such as a croak or a chirp, syllables and grit. Nine calls are sung from it through a coarse sample rate, and every family has a second voice for a close friend. They are rendered when a creature appears and kept in a small cache. A test compares the finished sound of all 95 and fails when two are too alike. At most five voices sound at once and only one of them idles, and leaving a scene ends them all.

**Places have air.** `useAmbience` plays the loop of a place with the tide of the day on top, on its own volume, and fades it out when the screen closes.

**The live line belongs to the app, not to a screen.** `src/api/live.ts` keeps the stream open and reconnects, slower after each failure. `LiveLink` puts what it hears into the duel slice, which ignores anything older than it already has. The duel screen is the normal battle screen with a clock on top.

### Making a hollow

A hollow is one class that extends `scene/BaseHollow.ts` and one line in `scene/hollows.ts`. The page only knows the interface `HollowScene` (`scene/hollow.ts`) and picks the scene by `state.place`.

- **The base does** what is the same everywhere: it follows the director, keeps the guests (`Company`), the camera (`Eye`), the dark around a decision (`Shade`), the rings, the joining, the theme and the mood. Its fields `act`, `t`, `mood`, `time`, `gaze`, `standing`, `script`, `element` and `passed(second)` are all a place needs to read.
- **A place must bring** `focus` (where the camera looks while somebody comes), `arrange(view)` (lay everything out), `happen(act, dt)` (every frame of an act), `answer(verdict)` (a ring was touched), `land(guest, grade)`, `animate(dt)` (its small lives), `still()` (reduced motion: nothing flies) and `paint(ctx)`.
- **A place may bring** `begin(act)`, `chordEnds()`, `feel(pointer, before)`, `dream(ctx, share)` (the vision before the greatest arrive), `finish` (what the rings are made of here, an `Adorn` of `approach/materials.ts`; the colours of the zones stay as they are), `nook` (where the thing to find once a day lies) and `lurking` (the grade of somebody who waits out of reach, so the mood can tell it in advance).
- **Somebody grown** (`encounter.grown`) gets a longer script in every place: from `script.mirror` until the leap only the reflection can be seen, larger than whoever comes. `drawReflection(ctx, x, line)` paints it below the line its feet stand on, and the mood gives still water (`flood`) and low light for it. A place that has no water draws its own instead, from the same moments. `Comer.grown` tells `arrivals.ts` to choose a way of its own.
- **For the page**, in its own pixels: `seen()` is the light around the guest, `shadowSpots()` the middle of each shadow, `findingSpot()` the thing to find. `onPage(dot)` turns any dot into pixels, through the camera.
- **In `paint`** the order is up to the place, but these belong in it: `company.drawInside` and `company.drawOutside`, `drawTrust` below the guest, `rings?.over(ctx)` during an approach, and `drawDark` last.
- **The ground** is `this.spot`, guests stand on `SEAT` below it. It is the same dot in every place (`floorOf` in `layout.ts`), because the page lays its words and the belt around it.
- **How guests come and go** is a `Door` (`scene/door.ts`): where they wait, how they make room, how they leave. How each one arrives is an `Arrival` in `scene/arrivals.ts`, a body and what is painted behind and before it, with sounds of its own (`cues`) if it needs them. A body is told how tall it is and how much `room` there is above the seat, because a phone on its side shows only 120 dots there. `afloat` takes its shadow away. The song, the search, the steps, the hints and the farewell of a place are one entry in `src/audio/hollows.ts`, and `show/sounds.ts` says which place uses which.
- **The mood** (`scene/mood.ts`) says how far the world has given way, in shares from 0 to 1. A place reads them in its own words: `charms` are the lights that answer, `dusk` dims, `night` is another world, `flood` is still water, `dark` is no light at all.
- **Paintings** are code in `art/scenes/<place>`, built into `public/scenes/<place>`.
- **To look at it**: `node tools/hollow/shoot.ts <folder> <place> <films> [wide|phone|low|large|vast|cinema|tablet|small]` in `apps/web` plays any part of a visit on a clock of its own and prints contact sheets. `EACH=1` keeps every picture, `CALM=1` asks for reduced motion. With `PRINTS=1` it also writes what every dot was, so two states of the code can be compared.
- **To keep it at 60 frames per second**: a picture drawn dot by dot is made once and kept (`stair/ripples.ts` rounds the sizes of a growing light, so it needs few), nothing is read back from a canvas during the show (one look costs 50 ms on a graphics card), and the `Veil` copies the whole view several times, so where nothing lies behind the painting a single multiplied rectangle does the same, and pictures that stay the same are dyed once (`stair/Dyed.ts`). The film `cost:<name>` prints the milliseconds of every part.

## Hosting

An undeclared `NODE_ENV` counts as production, and production refuses to start without `JWT_SECRET`, `DATABASE_URL` and `TRUST_PROXY_HOPS`. Set the hops to the number of proxies in front of the server. Too low and players share one rate limit, too high and the limit can be dodged.

Needs one long-running Node process and Postgres. Duels hold a response open for minutes, which serverless functions do not do. Every proxy in front has to pass `/api/live` on without buffering. The server asks for that with `X-Accel-Buffering: no` and sends a sign of life every ten seconds. This was tested on a local machine and through the Vite proxy, not yet behind the planned hosts.

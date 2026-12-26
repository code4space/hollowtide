# Deep Water

The brief behind `feature/bosses-and-polish`: bosses that are more than a longer fight, a guide that teaches by doing, a catch worth remembering, and teams you can understand before you choose them. Rules that stay are in `GAME_DESIGN.md`, the stage before this one is in `OVERHAUL.md`.

## What was wrong

| Symptom | Cause found in the game |
|---|---|
| Catching is a bar and then a picture | One small ring in a dark, still scene. The chance is a thin line at the bottom. A common guest joins in 1.4 seconds, and whoever joins is a small picture on a card |
| Players do not learn how a fight works | Lessons were optional, and the coach only commented. Nothing in the guide ever needed a heal, a command or a reaction |
| Bosses feel like ordinary fights | Wardens have a rule each, but share stage, size and pace with everybody else, and stand in a line of nodes |
| Teams are picked by level | The tiles show a face, a level and two elements. What somebody does is two pages away |
| Some choices never pay | A few reactions and passives win less often than plain damage |

## Pillars

1. **A fight is a question.** Every new enemy asks something that attack alone does not answer.
2. **Learn it by doing it.** The guide sets a scene, asks for one thing, and shows what it changed.
3. **The big moments are big.** A boss, a rare guest and a first win each get their own stage, sound and time.
4. **Never leave the table.** Whatever a decision needs is on the screen where it is made.
5. **You can always tell why you lost.**

## 1. The Undertow

Every Warden held something back, and it was not the tide. Under each island lies a **Sleeper**, rocked to sleep by the sea since before there were harbours. The sea has stopped. They are turning over.

- Feature `deep`, page `/deep`, battle mode `deep`. Opens with the last step of the guide. A Sleeper opens once its island is finished, and Adventure points the way.
- Nobody is lost down there, and a dive costs nothing but the team's time.

### How a Sleeper fights

One frame carries all five (`engine/sleepers`), and each has a rule of its own.

| Part | What it does |
|---|---|
| Moves with an answer | Each move says what it does and what helps against it, on the stage and before it lands |
| Tells | A great move is raised one turn before it lands (`tell`). The right answer breaks the Sleeper's Guard at once and marks it for two turns (`answered`) |
| Three phases | At two shares of its health it cannot be pushed further in one blow. The scene changes, a new rule joins the old one, and the team gets +1 Resolve and +15 Momentum |
| Parts | Arms, bubbles and copies with their own health and Guard. They fall with their owner |
| Marks | What hangs over whom, and over which place in the order |

What makes it hard is the rule, never the size of the numbers. Measured with 200 fights for each way to play: attack only never wins, always taking the biggest number wins one in seven, good play that has not understood the rule wins six in ten, knowing it wins 64 to 100%. The table stands in [GAME_DESIGN.md](GAME_DESIGN.md).

### The five

| Sleeper | Under | Rule in one sentence | Its dream |
|---|---|---|---|
| **Harrowhull** (Tide, Gloom), an octopus wearing a wreck | Drybell Cay | One arm covers it, the other drops an anchor on whoever is marked. Guard, and the anchor sticks | **Inkeeper**, Support |
| **Axolullaby** (Gloom, Bloom), a pale axolotl with lamps on its gills | Lanternmire | Doing the same kind of move twice in a row lights a pair of lamps. Three pairs and everybody sleeps. Three different kinds in a row and it loses the tune | **Insomnolotl**, Combat |
| **Fugurnace** (Ember, Lumen), a blowfish of molten glass | Kiln Atoll | Hard as glass, except while it breathes in. Hit it hard enough then and it bursts | **Pufferglass**, Tanker |
| **Tempesteel** (Spark, Frost), a storm eel | The Vane Stacks | Lightning strikes a place in the turn order, not a person. Move the order until the place is its own, and be ready for what it does without a storm | **Reelectric**, Combat |
| **Horologgerhead** (Lumen, Tide), a turtle with a clock for a shell | The Standing Sea | Every few rounds it turns everybody's health back to what it was. Break its Guard and the clock stops | **Tortock**, Support |

### Depths, and what they pay

| Depth | First win | Later wins |
|---|---|---|
| 1 Ankle Deep, about where its island ends | Its dream joins as a Familiar, once. A title, an Almanac page, a Moon Charm | A little Dust and Shards |
| 2 Over Your Head | Its **flag**, shown beside your name on the harbour and in duels. Shards | As above, more |
| 3 No Bottom | The flag turns gold. A second title | As above, more |

- Three **feats** each ask for a different team or a different way to win, paid once.
- **Notes** fill in with every try, so a defeat always leaves something behind. After a defeat the game names the move that cost most and what helps against it.
- Each week one Sleeper that was already beaten is **restless**, with a twist and one extra reward.
- The five dreams are never drawn. The roster ends at 95.

### What each one teaches about the rest of the game

A Sleeper is also an exam in something every fight has, so that nothing learned down there is only of use down there.

| Sleeper | Asks again for | Teams that shine |
|---|---|---|
| Harrowhull | Reading a sign over one friend, Guard, picking the right target | Anybody with a Tanker who covers |
| Axolullaby | All four kinds of moves, not only the best one | Cheap skills, sleep-proof Familiars, a full bar held back |
| Fugurnace | Saving, then everything at once | Momentum, commands, chains, Frost |
| Tempesteel | The turn order, and Guard as a move of its own | Tankers, whoever hurries, slows or delays |
| Horologgerhead | Breaking Guard on time, weather | Many small hits, weaknesses, extra Guard damage |

## 2. The drills

The guide has fifteen steps. Four of them are drills: guided fights with a fixed course. The server only accepts what the current step asks for, and answers anything else with `409 drill_step` and a reason. The page shows the same task, lights the one control that is needed and rests the others.

| Drill | Opens | Teaches |
|---|---|---|
| `turns` Taking Turns | Adventure | The order, the signs over foes, Guard, weak hits, Broken |
| `captain` Your Word | The Journal | Healing when it matters, Resolve, a command before the blow |
| `together` One After Another | The Arena | Full Crew, Set Up, a reaction, a chain, an ultimate |
| `weather` Under a Changing Sky | The Spire, the Undertow | Which elements a sky lifts, for both sides, changing it, reading it before a fight |

Two more work the same way, but nobody has to play them: `elements` The Soft Spot (weak hits, and who should take a blow) and `ultimates` The Big Moment (what fills Momentum, and an ultimate that is not about damage).

- Every step is a scene, a short explanation (two lines at most a page), a task, and what came of it.
- A step asks a question where it can: two or three controls are lit, and a wrong answer says why it would not have worked.
- The page never knows the right answer. It knows what is lit, and what the server said to the last try.
- What came of a step is compared with what would have come of another move. Both numbers are played by the engine, not written down.
- Each drill ends with a few free turns and one open goal: do the taught thing once, unasked ("Make one Chain"). What came of every turn is told, a missed chance with its number. The turns go on until the goal was reached, with help that gets clearer after two misses.
- Where a step teaches reading a plate, the numbers and tags over the foes stay away until the answer was right.
- A drill takes one to two minutes. Leaving it costs nothing, a reload finds the same step.
- Players from before keep everything they had opened (`migrations/0003_undertow.sql`).

## 3. A catch worth remembering

- The stage comes closer with every touch. The ring belongs to the creature, not to the interface: its size, its element, its colours.
- **Perfect, good and missed** differ in picture, sound, weight and the guest's own face. Perfects in a row play a tune that rises.
- **In Tune:** three Perfects in a row make up for one miss of the same approach, once. It then counts as Good.
- Rarer guests ask for more, never for faster fingers. **Long rings** from tier 5: press at the glow, let go where the ring is used up. Letting go early is forgiven by half again the usual window, and holding on too long costs hardly anything. A press that was right but let go far too soon still counts as Good. **Two verses** from tier 6, with a breath of 2.2 seconds between them.
- The answer is played, not shown. How long a guest thinks depends on its rarity and on how close it was, never on the answer. Its looks and steps are drawn from the encounter, so nothing gives the answer away.
- Then the joining. Tiers 1 and 2 are glad on the spot. Tiers 3 to 5 stand on a stage of their element. Tier 6 is drawn into the sky by falling stars, tier 7 breaks the moon, tier 8 opens its eyes in the dark. After that comes the plate: one cut gem for each tier, name, role, elements, nature, ultimate, and what it is worth to your crew.
- From the bait until the guest has answered and left the screen, the guide says nothing, because anything it said could give the answer away.
- Rarity is a row of cut gems and a word. Stars mean growth, everywhere.
- Any press ends a scene, and a known kind has a shorter one. With reduced motion there is only the plate.
- The first ring of all is a lesson that waits for the player and counts for nothing. So is the first long one.

| Tier | Rings | Long ones | Seconds of an approach | Seconds from the answer to the plate, new / known |
|---|---|---|---|---|
| 1, 2 | 3 | 0 | 5.5 | 0.9 / 0.4 |
| 3 | 4 | 0 | 6.6 | 2.1 / 1 |
| 4 | 4 | 0 | 6.6 | 2.1 / 1 |
| 5 | 4 | 1 | 7.6 | 3 / 1.6 |
| 6 | 3 + 3 | 2 | 13.5 | 5.6 / 4 |
| 7 | 3 + 4 | 2 | 14.6 | 6.8 / 5.1 |
| 8 | 4 + 4 | 3 | 16.7 | 9.2 / 7.2 |

The chances stayed where the stage before had put them. First try with Reed and 10 kinds, measured with `npm run sim:catching` (20,000 approaches each):

| Tier | Beginner, before / after | Good hands, before / after | All Perfect, before / after |
|---|---|---|---|
| 1 | 61.7 / 61.8% | 73.4 / 73.3% | 88 / 88% |
| 3 | 46.8 / 46.8% | 55.9 / 56.1% | 68.8 / 68.8% |
| 5 | 28.9 / 28.5% | 34.7 / 34.3% | 44 / 44% |
| 6 | 21.3 / 20.9% | 25.6 / 25.3% | 33 / 33% |
| 7 | 17.4 / 17.1% | 21.0 / 20.7% | 27.5 / 27.5% |
| 8 | 13.6 / 13.4% | 16.4 / 16.1% | 22 / 22% |

## 4. Choosing a team

Every place that picks a team (arena, islands, Spire, duels, Undertow) uses the same panel: what a Familiar does, in facts, with its passive, trait and numbers, what it adds to or takes from the team as it stands, a comparison with whoever it would replace, and the reason when it cannot come along. Looking never changes the choice.

- **A mouse reads by resting**, keys by walking, a thumb by tapping. Only a thumb needs a second press to pick, so nobody is picked by accident.
- **What it changes** is told for each of the three places, with the best one named and why. When the team is better as it is, the panel says that too.
- **Words of the game** such as Guard, Chain or Set Up are underlined and explained where they stand.
- **Finding** works by name and by deed: "heals", "taunt", "breaks guard", "weather".

## 5. Ordinary fights

- Every blow has weight that follows its strength: a pause, a push, particles of its element.
- Foes have **quirks** you can see: somebody leads, somebody guards the one behind, somebody hoards Momentum. Each has an answer.
- Reactions and passives that never paid are raised to where they are a choice.
- Goals ask for teams nobody would try otherwise.

## Numbers

Before is the end of the gameplay overhaul, after is the end of this stage. The full tables are in [GAME_DESIGN.md](GAME_DESIGN.md).

| | Before | After |
|---|---|---|
| Forms that can join | 90 | 95 |
| Ultimates with a scene of their own | 52 | 57 |
| Fights against something larger than the team | 0 | 5 Sleepers, 3 depths each, 1 restless a week |
| Guided fights | 1, with hints | 6 drills, 4 of them part of the guide |
| Rounds of the first fight, alone, by starter | 6 to 14, up to 21 | 2 to 6 |
| Wardens, sensible play | 59 to 77% | 62 to 79% |
| Duels, share the first side wins | 51% | 51% |
| Lowest and highest form in duels | 45 and 57% | 44 and 58% |
| Chance to catch, all tiers | see section 3 | the same within half a point |

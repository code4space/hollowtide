# Gameplay Overhaul

The brief behind `feature/gameplay-overhaul`: what was wrong, what replaces it, and the numbers before and after. Rules that stay are in `GAME_DESIGN.md`.

## What was wrong

| Symptom | Cause found in the code |
|---|---|
| Ultimates feel flat | There were three in the whole game, one for each role. All shared one windup, one burst, one sound |
| Defeats feel the same | `faint` was one puff and one sound for all 90 forms |
| Familiars feel alike | The element skill was the same for every role, the plain attack and the items were the same for all |
| Items feel like chores | Six items, two for each role, always the same, best used at once |
| Too much bait, no searches | One search was paid together with 3 to 6 charms, while a Shell already caught most guests at 100% |
| Catching means nothing | 70 to 100% on common guests, and refusals only cost another charm |
| "Rarest" jumps back to "Newest" | The order only lived in the address. Every link to the collection without it reset it |
| Lessons do not stick | They were text only |

## Pillars

1. **Every Familiar has a moment of its own.** Nobody shares an ultimate or a way to fall.
2. **The team is more than three turns.** Chains, reactions and commands reward planning a round together.
3. **What you see is what happened.** Each effect on screen says who, what and how much.
4. **Catching is a skill.** Luck decides less than your hands and your preparation do.

## 1. Battle

### Ultimates

- Each family has its own `ultimate` in its kit, beside `knack` and `signature`: 52 in all, each with its own name, mechanics, staging and sound.
- They still cost the full Momentum bar of the team, so the question is whose moment it is.
- Every fight begins with 40 of 100 Momentum on both sides. Before, only 61 to 69% of arena fights lasted long enough for one ultimate, and the first came in round 4 or 5. Now 86 to 92% have one, it comes about round 3, and who wins changed by no more than 3 points.
- Every rank of a skill makes the ultimate 3% stronger, so training the rest of the kit is never wasted.
- The server sends `facts` for every skill, ultimate and command: short lines with an icon, built from the effects themselves, so a text can never disagree with the rules.

- 52 different ultimates moved the forms apart in duels: 38 to 59% wins. The weak kits (Bloom, the frost guards, the bog) got better numbers and twenty early forms a measured share of help, so all 90 win 45 to 57% again.

### Chain

- A skill or ultimate that hits a foe which **another** teammate hit with a skill in the same round adds a link. Each link before it adds 12% damage. From the third link on it also chips 1 more Guard and gives 6 Momentum.
- Plain attacks neither add a link nor profit. That makes them what they should be: a way to save cooldowns, never the best plan.

### Element skills by role

The skill of each element keeps its name and its status, because reactions depend on it. The role adds a twist: Tanker raises a small barrier with it, Support heals the weakest teammate a little, Combat has 15% more critical chance.

### Summons

Some moves call a temporary helper. It acts at the start of every round for a few rounds and leaves when whoever called it falls.

| Id | Called by | Each round |
|---|---|---|
| `swarm` | Filabee's ultimate | Three stings of 26% on random foes, and 4 Momentum |
| `shade` | Hollowulf's ultimate | Strikes a random foe for 70% |
| `snowman` | Glasshush's ultimate | Shields the weakest teammate |
| `smallSun` | Halcyora's signature | Heals the team by 5% |
| `pinwheel` | Fizzard's signature | A 35% spark at a random foe, and a 35% chance to burn each |

### Captain

Items are gone. The player is the captain, gives **commands**, and pays with **Resolve**.

- Resolve starts at 2, grows by 1 each round and by 1 when a teammate falls, and holds 5.
- One command a round, on the turn of any of your Familiars, without ending that turn. Each has a cooldown.
- Four commands are known from the start. Each Warden teaches one more. Four can be taken into battle, chosen while preparing.

| Command | Cost | Rest | Does | Learned from |
|---|---|---|---|---|
| Press the Attack | 2 | 3 | The whole team hits 25% harder, for one turn each | start |
| Hold the Line | 2 | 3 | Team takes 35% less until the one acting now acts again | start |
| Catch Your Breath | 2 | 3 | A teammate restores 25% HP and is cured | start |
| Find the Gap | 2 | 2 | The next hit of whoever acts counts as a weakness hit, whatever its element | start |
| Sound the Bell | 2 | 3 | A foe loses 1 Guard and moves to the end of the round | Tollgrim |
| Not Yet | 4 | once | A fallen teammate stands up with 30% HP | Murkmother |
| All Hands | 3 | 4 | Everyone who stands strikes one foe for 55% at once | Slagmaw |
| Come About | 2 | 3 | Teammates still to act go next, and all cooldowns drop by 1 | Vanegloria |
| Turn the Tide | 3 | 4 | Gain 35 Momentum, the other side loses 20 | Thalassar |

Why not simply better items: items belonged to a creature, so they competed with its own abilities and were used the moment they helped. Commands belong to the player, compete with **each other** for one small resource, and answer what the foes announce. Rivals on High Stakes have a captain too.

### Staging

Everything below is code in `apps/web/src/features/battle`: `ultimateBeats.ts` turns the events of the server into moments, `fx/show` draws them.

- **Camera.** The stage gets a real camera: it can frame one Familiar, a side or everybody, push in, hold and shake. Ultimates, breaks, the last blow and a defeat use it. A plain attack never does.
- **Ultimate, 2.4 to 4.3 seconds with all its results at normal speed:** call (the Familiar's own voice, light goes down, name and what it does) → windup (its own) → strike (its own, hit by hit on real damage events) → aftermath (what changed, in words and icons). Speed settings and skip apply. Reduced motion shows name, facts and results without the travel. Scenes live in `fx/show/scenes`, one for each of the 71, with 109 sculpted props. Each has its own music, and the blows fall on the beat of it (`score.ts`). Words told before the first blow share the time a scene keeps for them (`lead`), and no word between two blows holds up the music.
- **Skills** have a short picture that says what they do (`fx/show/sketches`), over within 1.1 seconds. What an ultimate leaves for a later turn is one of them (`later.ts`). Commands have one too, and it comes from the corner of the captain.
- **Helpers** stand on the stage beside whoever called them, leap at whom they hit, and leave with a word.
- **The end** is a moment of its own: the word rises, the tide takes the stage, and the result comes out of it.
- **Defeat, by what the body is made of,** fourteen kinds in `stage/defeat`, never one puff for all. Survivors react by nature. A line says who fell and what the team lost with it. The last blow of a battle gets its own beat.
- **Feedback.** Damage numbers by weight, a word and a shape for weak and resisted (never colour alone, also below a critical hit), numbers appear where the body stands at that moment, buffs rise and debuffs sink with their icon, whose turn begins is announced on the stage, a Chain counts up beside the target.

### What the screen promises

Playing showed that a display that is nearly right costs turns. These rules hold now:

- **The sign over a foe** is what it will do if nothing changes, and it turns over at once when a lure, a taunt or a Muffle changes that. "Thinking again" means that even the server does not know yet.
- **The rope** shows the real order of the next round, with the turning wind of the Vane in it.
- **The forecast** says "Fells" only when it will. When a hit is strong enough but the target cannot fall yet, it says "Stays up". Nobody falls before their first turn.
- **The aim** starts at a foe that would fall, then at the last target, then where the most damage is not wasted. When a foe draws every attack, the line says so.
- **A Warden's lesson** has its own moment on the result screen: which command it teaches, what it does, and a button to take it along at once.

## 2. Catching

### Search

- One search calls one guest. The five at once are gone. Guests of an old party that still wait keep coming one by one, none is lost.
- At any time you can **scatter bait** instead of spending a search: 4 Reed calls anyone, 3 Shell brings more of tiers 3 to 5 (about 62% instead of 45%, and fewer rare ones for it), 3 Pearl brings more of tier 5 and up (about 25% instead of 14%). The plate and the odds book show the exact numbers of the moment, with trails and the climbing rare chance in them. So spare bait is always worth something.
- **Tide of the day:** two elements are twice as likely, and change at midnight UTC.
- Rare guests come with standing: tier 6 from 6 kinds befriended, tier 7 from 14, tier 8 from 24. The screen says what opens next.

| Tier | Encounter before | Encounter after |
|---|---|---|
| 1 | 14% | 20% |
| 2 | 30% | 30% |
| 3 | 14% | 20% |
| 4 | 24% | 16% |
| 5 | 10% | 8% |
| 6 | 5.5% | 4% |
| 7 | 2% | 1.6% |
| 8 | 0.5% | 0.4% |

Rare means tier 6 and up. The guarantee stays at 30 searches, and from the 15th on each one adds 4 points.

### The approach

1. Choose a bait. It is spent now.
2. Three to eight rings close in on the guest. Touch when a ring meets the glow: **Perfect**, **Good** or **Missed**. A dull ring is a decoy: leave it alone. Rarer guests bring long rings and a second verse, see [DEEP_WATER.md](DEEP_WATER.md).
3. How the rings move depends on the nature of the guest: a sleepy one is slow and long, a shy one lingers, a playful one rushes, a mischievous one sends decoys.
4. The chance climbs on screen with every ring, and then the guest decides.

The server draws the rings, keeps them with the encounter, judges the touches, and rolls. The browser only reports when it was touched. Leaving in the middle keeps the bait: the same approach waits. Once the last ring has closed the touches are stored, so leaving cannot undo a miss. The server does not compare the touches with the clock on the wall, so a changed browser could report perfect ones. That stays a known limit while catching is not competitive: the best it can give is what good hands give, at most 95%.

`chance = base × bait × approach × trust × standing × company`, at most 95%.

| Tier | Before, Reed / Shell / Pearl | Base after | Attempts |
|---|---|---|---|
| 1 | 80 / 100 / 100 | 32% | 4 |
| 2 | 70 / 100 / 100 | 30% | 4 |
| 3 | 50 / 75 / 100 | 25% | 4 |
| 4 | 40 / 60 / 80 | 20% | 4 |
| 5 | 30 / 45 / 60 | 16% | 3 |
| 6 | 20 / 30 / 40 | 12% | 3 |
| 7 | 12 / 18 / 24 | 10% | 3 |
| 8 | 8 / 12 / 16 | 8% | 3 |

- **Bait:** Reed ×1. Shell ×1.25 and wider rings. Pearl ×1.6, and a miss still counts as Good. Moon always succeeds, without rings.
- **Approach:** from ×1 for all missed to ×2.5 for all Perfect.
- **Trust:** each refusal adds 25% of the base for the next attempt.
- **Standing:** 1% for each kind befriended, up to 25%.
- **Company:** 10% when the lead Familiar shares an element with the guest.
- **Newcomer's luck:** at least 60% until three kinds have joined, and up to 90% with good hands, so the first catches already reward them.
- **It got away** after the last attempt, but not for nothing: it leaves a trail. One search in four follows a trail while there is one, and that guest arrives trusting you as if refused twice, with all its attempts left. Every escape also leaves 10 dust.
- **Known faces:** for a kind already befriended the lead Familiar can make the approach. It counts as Good throughout, so nobody has to play for a duplicate.

What a guest costs now, with 10 kinds befriended and no help from the lead. "Good hands" means a mix of Good and Perfect.

| Tier | First try, all missed | First try, good hands, Reed | First try, all Perfect, Reed | Joins in the end, good hands, Reed | Baits for it |
|---|---|---|---|---|---|
| 1 | 35% | 67% | 88% | 100% | 1.4 |
| 2 | 33% | 63% | 83% | 100% | 1.5 |
| 3 | 28% | 52% | 69% | 100% | 1.7 |
| 4 | 22% | 42% | 55% | 97% | 2.0 |
| 5 | 18% | 33% | 44% | 81% | 2.1 |
| 6 | 13% | 25% | 33% | 68% | 2.3 |
| 7 | 11% | 21% | 28% | 60% | 2.4 |
| 8 | 9% | 17% | 22% | 51% | 2.5 |

### Bait economy

One rule for all sources together: about **1.75 baits for each search**. Good hands need 1.5 for a guest and weak ones 1.9. Reed is the everyday bait, Shell comes from effort, Pearl from milestones, Moon from the few biggest ones. What is left over can be scattered for another guest, so no bait is ever without a use.

Measured with bots that play about 130 fights and 400 searches (`npm run bots`). A first version gave two baits for each search, which left even more behind than the old game, so Shell was cut by a third:

| Bait in hand at the end | Reed | Shell | Pearl | Together |
|---|---|---|---|---|
| Old game | 10 | 138 | 113 | 261 |
| Now, somebody who never scatters | 59 | 29 | 42 | 130 |
| Now, somebody who scatters what is spare | 6 | 3 | 5 | 14 |

The table of all sources before and after is at the end of this file.

## 3. Collection and team

- Order is a preference, not an address: remembered on the device, shared by the collection and the screen before a battle, never touched by a filter. New: Element, and a direction.
- Tiles show role, power and place in the team. Selected ones carry their number.
- Compare two or three side by side: stats, elements, all abilities.
- "In my team" is a filter like any other, answered by the server, so order and search work inside it.
- The team panel shows roles, weaknesses, reactions, bonuses, and the four commands. It warns about gaps and can suggest a team.
- **Watch:** the page of a Familiar plays any of its moves on a real stage. The server rehearses it (`GET /roster/:id/rehearsal?skill=`), so the numbers are its own.

## 4. Practice

`/practice` holds lessons that are played, not read. All can be repeated, and the first time pays a little.

| Lesson | The player does |
|---|---|
| Taking Turns, Your Word, One After Another, Under a Changing Sky | The four drills of the guide, see `DEEP_WATER.md` |
| The Soft Spot | Finds the weakness, sees a resisted hit, sends the right one to take a blow. The wheel of elements hangs beside it |
| The Big Moment | Fills the bar, and stops their ultimate with one of their own |
| Growing Up | Raises a sample line, picks a branch, compares before and after |
| Gently Does It | Plays the approach without bait |

Battle lessons are real battles on the server with fixed teams (`mode: 'practice'`), so they can never teach something the game does not do.

## 5. Motion and menus

Menu icons live: each has one idle of its own, wakes on hover, gives way on press and shows clearly where you are. One set of durations and curves for the whole game. Something new announces itself once and then stays quiet. Reduced motion is respected everywhere.

## Contracts

- `finisher` is called `ultimate` everywhere. The stored counter key stays `finishers`.
- `move` events carry the `id` of the ability, so the stage never has to guess from a name.
- Old saved battles must open: new state fields are optional, unknown planned actions are chosen again.
- Items in saved expeditions and tower runs are ignored.

## Every source of searches and bait, before and after

Dust and shards are left out, they hardly changed. Goals that rotate are shown as the mean of one goal.

| Source | Before | After |
|---|---|---|
| Start of the game | 10 Search, 8 Reed, 6 Shell, 4 Pearl, 1 Moon | 8 Search, 12 Reed, 4 Shell, 1 Pearl, 1 Moon |
| Arena won | 2 Search, 3 Reed, 2 Shell, 1 Pearl | 2 Search, 3 Reed, 1 Shell |
| High Stakes won | 4 Search, 2 Reed, 3 Shell, 2 Pearl | 3 Search, 2 Reed, 3 Shell, 1 Pearl |
| Fight lost | 1 Reed | 1 Reed |
| Captain level | 2 Search, 2 Shell | 1 Search, 1 Shell |
| Duel won | 2 Search, 2 Shell, 1 Pearl | 1 Search, 2 Shell |
| Duel lost | 1 Reed | 1 Reed |
| Easy daily goal, mean | 1.3 Search, 1.3 Reed, 0.7 Shell | 0.7 Search, 2.7 Reed |
| Daily goal, mean | 1.6 Search, 0.7 Shell, 0.2 Pearl | 1.2 Search, 1 Reed, 0.6 Shell |
| Big weekly goal, mean | 4.3 Search, 1 Shell, 1.3 Pearl, 1 Moon | 4.3 Search, 2.7 Reed, 3 Shell, 0.3 Pearl, 1 Moon |
| Weekly goal, mean | 2.8 Search, 1.5 Reed, 1.6 Shell, 1 Pearl | 2.8 Search, 2.1 Reed, 1.8 Shell, 0.4 Pearl |
| Story chapters, all 16 | 59 Search, 10 Reed, 35 Shell, 49 Pearl | 59 Search, 18 Reed, 45 Shell, 22 Pearl |
| Side requests, all 15 | 28 Search, 8 Reed, 24 Shell, 16 Pearl | 31 Search, 9 Reed, 23 Shell, 7 Pearl |
| Ladders, all 69 | 124 Search, 40 Reed, 113 Shell, 119 Pearl, 6 Moon | 165 Search, 54 Reed, 106 Shell, 41 Pearl, 6 Moon |
| Drybell Cay, first visit | 14 Search, 7 Reed, 7 Shell, 7 Pearl, 1 Moon | 13 Search, 11 Reed, 10 Shell, 4 Pearl, 1 Moon |
| Lanternmire, first visit | 15 Search, 13 Shell, 8 Pearl, 1 Moon | 14 Search, 6 Reed, 13 Shell, 4 Pearl, 1 Moon |
| Kiln Atoll, first visit | 16 Search, 13 Shell, 10 Pearl, 1 Moon | 15 Search, 6 Reed, 15 Shell, 5 Pearl, 1 Moon |
| The Vane Stacks, first visit | 16 Search, 13 Shell, 14 Pearl, 1 Moon | 16 Search, 6 Reed, 14 Shell, 7 Pearl, 1 Moon |
| The Standing Sea, first visit | 18 Search, 12 Shell, 15 Pearl, 2 Moon | 14 Search, 6 Reed, 22 Shell, 8 Pearl, 2 Moon |
| Tower floor, normal, first time | 1 Search, 1 Shell | 1 Search, 2 Reed |
| Tower floor, normal, each week | 1 Reed | 1 Reed |
| Tower floor, elite, first time | 2 Search, 2 Shell, 1 Pearl | 2 Search, 2 Shell |
| Tower floor, elite, each week | 3 Search, 3 Shell, 1 Pearl | 2 Search, 2 Shell |
| Tower floor, boss, first time | 4 Search, 3 Pearl | 3 Search, 3 Shell, 1 Pearl |
| Tower floor, boss, each week | 4 Search, 4 Shell, 2 Pearl | 3 Search, 3 Shell, 1 Pearl |
| Tower milestones, all | 88 Search, 10 Moon | 56 Search, 46 Shell, 13 Pearl, 10 Moon |
| Almanac milestones, all | 49 Search, 4 Shell, 31 Pearl, 6 Moon | 44 Search, 4 Reed, 29 Shell, 23 Pearl, 6 Moon |

Moon charms from High Stakes fell from 15% to 8% for each win.

## Tools

| Tool | What it is for |
|---|---|
| `apps/web/tools/theatre` | Plays any move, defeat, command, helper or ending on the real stage. `shoot.ts` makes contact sheets of it in slow motion |
| `npm run sim -w apps/api` | Fights by the thousand: arena, growth, teams, species, islands, newcomers, duels. Three kinds of player: only attacks, takes the biggest number, plays with thought |
| `npm run bots -w apps/api` | Whole players from the first day on, through the real API |

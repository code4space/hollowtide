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

- Each family has its own `ultimate` in its kit, beside `knack` and `signature`: 57 in all, each with its own name, mechanics, staging and sound.
- They still cost the full Momentum bar of the team, so the question is whose moment it is.
- The server sends `facts` for every skill, ultimate and command: short lines with an icon, built from the effects themselves, so a text can never disagree with the rules.

### Chain

- A skill or ultimate that hits a foe which **another** teammate hit with a skill in the same round adds a link. Each link before it adds 12% damage. From the third link on it also chips 1 more Guard and gives 6 Momentum.
- Plain attacks neither add a link nor profit. That makes them what they should be: a way to save cooldowns, never the best plan.

### Element skills by role

The skill of each element keeps its name and its status, because reactions depend on it. The role adds a twist: Tanker raises a small barrier with it, Support heals the weakest teammate a little, Combat hits harder.

### Summons

Some moves call a temporary helper. It acts at the start of every round for a few rounds and leaves when whoever called it falls.

| Id | Called by | Each round |
|---|---|---|
| `swarm` | Filabee's ultimate | Three small shocking stings on random foes, and 4 Momentum |
| `shade` | Hollowulf's ultimate | Strikes the weakest foe |
| `snowman` | Glasshush's ultimate | Shields the weakest teammate |
| `smallSun` | Halcyora's signature | Heals the team a little |
| `pinwheel` | Fizzard's signature line | Burns one random foe |

### Captain

Items are gone. The player is the captain, gives **commands**, and pays with **Resolve**.

- Resolve starts at 2, grows by 1 each round and by 1 when a teammate falls, and holds 5.
- One command a round, on the turn of any of your Familiars, without ending that turn. Each has a cooldown.
- Four commands are known from the start. Each Warden teaches one more. Four can be taken into battle, chosen while preparing.

| Command | Cost | Rest | Does | Learned from |
|---|---|---|---|---|
| Press the Attack | 2 | 3 | Team deals 25% more until the one acting now acts again | start |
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

- **Camera.** The stage gets a real camera: it can frame one Familiar, a side or everybody, push in, hold and shake. Ultimates, breaks, the last blow and a defeat use it. A plain attack never does.
- **Ultimate, 1.6 to 2.6 seconds at normal speed:** call (the Familiar's own voice, light goes down, name and one line) → windup (its own) → strike (its own, hit by hit on real damage events) → aftermath (what changed, in words and icons). Speed settings and skip apply. Reduced motion shows name, facts and results without the travel.
- **Defeat, by what the body is made of,** never one puff for all. Survivors react by nature. A line says who fell and what the team lost with it. The last blow of a battle gets its own beat.
- **Feedback.** Damage numbers by weight, a word and a shape for weak and resisted (never colour alone), buffs rise and debuffs sink with their icon, whose turn begins is announced on the stage, a Chain counts up beside the target.

## 2. Catching

### Search

- One search calls one guest. The five at once are gone. Guests of an old party that still wait keep coming one by one, none is lost.
- Out of searches? **Scatter bait** instead: 4 Reed calls anyone, 3 Shell makes tier 3 to 5 twice as likely, 3 Pearl makes tier 5 and up twice as likely. So spare bait is always worth something.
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
2. Three to five rings close in on the guest. Touch when a ring meets the glow: **Perfect**, **Good** or **Missed**. A dull ring is a decoy: leave it alone.
3. How the rings move depends on the nature of the guest: a sleepy one is slow and long, a shy one lingers, a playful one rushes, a mischievous one sends decoys.
4. The chance climbs on screen with every ring, and then the guest decides.

The server draws the rings, keeps them with the encounter, judges the touches, and rolls. The browser only reports when it was touched. Leaving in the middle keeps the bait: the same approach waits.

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

- **Bait:** Reed ×1. Shell ×1.25 and wider rings. Pearl ×1.6, and a miss does not count against you. Moon always succeeds.
- **Approach:** from ×1 for all missed to ×2.5 for all Perfect.
- **Trust:** each refusal adds 25% of the base for the next attempt.
- **Standing:** 1% for each kind befriended, up to 25%.
- **Company:** 10% when the lead Familiar shares an element with the guest.
- **Newcomer's luck:** never below 60% until three Familiars have joined.
- **It got away** after the last attempt, but not for nothing: it leaves a trail. One search in four follows a trail while there is one, and that guest arrives trusting you as if refused twice. Every escape also leaves 10 dust.
- **Known faces:** for a kind already befriended the lead Familiar can make the approach. It counts as Good throughout, so nobody has to play for a duplicate.

### Bait economy

One rule for every source: about **two baits for each search**, because an average guest takes about two attempts. Reed is the everyday bait, Shell comes from effort, Pearl from milestones, Moon from the few biggest ones.

The table of all sources before and after is at the end of this file.

## 3. Collection and team

- Order is a preference, not an address: remembered on the device, shared by the collection and the screen before a battle, never touched by a filter. New: Element, and a direction.
- Tiles show role, power and place in the team. Selected ones carry their number.
- Compare two side by side: stats, elements, all abilities.
- The team panel shows roles, weaknesses, reactions, bonuses, and the four commands.

## 4. Practice

`/practice` holds lessons that are played, not read. Each is one minute, highlights one thing at a time and waits for the player to do it. All can be repeated. The guide offers them at the moment they matter and never forces one.

| Lesson | The player does |
|---|---|
| Turns | Attacks, guards against an announced blow, uses a skill |
| Elements | Finds the weakness, breaks a Guard, sees a resisted hit |
| Skills together | Sets up a status, triggers a reaction, builds a Chain |
| Ultimates | Fills the bar and lets one go |
| Captain | Reads an intent and answers it with a command |
| Evolution | Raises a sample line, picks a branch, compares before and after |
| Catching | Plays the approach without bait |

Battle lessons are real battles on the server with fixed teams (`mode: 'practice'`), so they can never teach something the game does not do.

## 5. Motion and menus

Menu icons live: each has one idle of its own, wakes on hover, gives way on press and shows clearly where you are. One set of durations and curves for the whole game. Something new announces itself once and then stays quiet. Reduced motion is respected everywhere.

## Contracts

- `finisher` is called `ultimate` everywhere. The stored counter key stays `finishers`.
- `move` events carry the `id` of the ability, so the stage never has to guess from a name.
- Old saved battles must open: new state fields are optional, unknown planned actions are chosen again.
- Items in saved expeditions and tower runs are ignored.

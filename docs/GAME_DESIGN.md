# Game design

Pillars: readable tactics, every catch is useful, always a next goal, no way to pay.

Why battle, catching and rewards work the way they do now, with everything before and after, is told in [OVERHAUL.md](OVERHAUL.md). The three hollows, raising, trials, ability ranks, team strategies, the Tide Mill and the first mate were worked out in [WILD_SHORES.md](WILD_SHORES.md), which has every number.

Everything in the game is original: creatures, people, places, music and names. [WORLD.md](WORLD.md) is the reference for story and tone.

## Battle

Up to 3v3. The aim is that a team is chosen for what its members do **for each other**, not for the highest numbers.

### The round

- Speed decides the turn order each round. The order is shown, and some abilities change it.
- Foes show their next move: what it is, whom it is meant for and how much it is likely to take, barriers not counted. The one it is meant for carries the same number on its own plate, and the part of its health that is at stake is striped. Guard, Taunt, Hide, Fog Jar and moving first are answers to it. A Broken or sleeping foe shows none, and if it wakes early it acts without warning.
- **Nobody falls before a first turn.** Until then a hit that would end them leaves 1 HP, and an anchor on the plate says so. The order of the first round must not decide the fight.
- **Captain commands** do not end the turn. They cost Resolve, which the whole team shares: 2 at the start, 1 more each round and whenever a teammate falls, up to 5. Each command has a cooldown, and only one is given per round. A captain brings four of nine, chosen before the fight.
- **Openings**: each family line has a skill that does more under one condition, such as against a chilled foe, or as the last one standing.
- **Chain**: a skill on a foe that another teammate hit with a skill in the same round adds a link, and each link before it adds 12% damage. Plain attacks take no part.
- **Helpers**: some abilities call somebody who stays a few rounds and acts at the start of each.
- **Pressure**: from round 8 on, every hit deals 12% more, and again each round. It ends standstills, on both sides alike.
- Round 30 ends the fight in favour of the healthier side. A tie goes to the player. A Warden still standing wins, because outlasting it is not beating it.

### Damage and answers

- **Elements**: ten, each strong against two (1.5x) and resisted by two (0.67x). Nobody is ever immune, so no team is locked out of a fight.
- **Guard gauge**: weakness hits chip it. At zero the target is Broken, loses its next turn and takes 40% more damage.
- **Momentum**: every fight begins at 40 of 100, on both sides. Attacks, guarding, weakness hits, breaks, reactions, knockouts and a fallen teammate fill it. At 100 any creature can use its ultimate. Some abilities feed or drain it.
- **Barrier** lasts until the owner's turn in the next round, so shielding a teammate who has yet to act still works.
- **Statuses**: burn, poison, chill, shock, sleep. One at a time. Sleep cannot be chained.
- **Conditions** last a few turns. Besides attack, defence and speed: Regrowth, Thorns, Evasion, Guarded, Mirror, Counter, Linked, five coats that mark or infect attackers, and against foes Marked, Seeded, Muffled, Withered and the Lit Fuse.

### What makes a creature itself

| Part | Who has it |
|---|---|
| Role | Tanker, Combat or Support. Gives the passive and a twist to every command |
| Knack | One ability of the family line, from the first level |
| Element ability | Shared by the element |
| Signature | From level 5. The last form of a line adds something to it |
| Ultimate | Every family line has its own, with its own scene and music |
| Gift | One rule that is always on, such as "Hits 45% harder while it is the fastest on the field". Every line has its own, and some evolutions change it |

Each gift is used by one line or one form. They all say when they work, so a player can build around them. What the ranks of an ability bring is told under Growth.

### Reactions

Hitting a foe that carries a status with the right element sets it off, gives 20 Momentum and uses the status up, except Wildfire, which keeps it.

| Reaction | Status | Element | What happens |
|---|---|---|---|
| Wildfire | burn | gale | 80% more damage, the burn jumps to the other foes |
| Shatter | chill | stone | Double damage and 1 more Guard chipped |
| Conduct | shock | tide | 35% more damage, half of it hits the other foes too |
| Flashpoint | poison | ember | 130% more damage, and the poison that is left goes off at once |
| Rude Awakening | sleep | lumen | Double damage, and the target is Marked |

### Weather

Some abilities and some places bring weather for 4 rounds. Two elements hit 20% harder, and one more rule holds for everybody. New weather replaces the old.

| Weather | Elements | Rule |
|---|---|---|
| Spring Tide | tide, frost | Nobody can be burned, and anyone chilled or slowed takes 15% more damage |
| Kiln Heat | ember, stone | New barriers are 30% weaker |
| Thunderhead | gale, spark | Critical chance is 6% higher |
| Overgrowth | bloom, venom | Healing and poison are 30% stronger |
| Long Dusk | gloom, lumen | Statuses and marks last one turn longer |

### Habits of foes

In the arena, on the islands and in the Spire one or two foes of a fight may have a habit. It hangs as a badge on the plate, introduces itself with its answer when the fight begins, and says what it does whenever it does it. Previews of a fight name it, so a team can be chosen for it.

| Habit | From level | What it does | The answer |
|---|---|---|---|
| Hothead | 5 | Hits 35% harder for each round that nobody touches it, up to 105% | Any hit cools it down |
| Ringleader | 7 | While it stands, the others hit 35% harder | Fell it first, or Break it or put it to sleep |
| Bodyguard | 11 | Every other round it takes a blow meant for somebody else, and then takes 40% more until the round ends | Let it catch something small, or hit all of them |
| Coward | 12 | Below 45% HP it runs behind the others and restores 30% HP | Finish it before its turn, or Break it |
| Hoarder | 20 | Puts 15 Momentum aside each round and throws it in at 45 | Break or fell it, and the savings are yours |
| Copycat | 28 | After its own move it repeats the last skill of your team at half strength | Let an Attack or a Guard come last |

The first places of Drybell, drills, duels and Wardens have none. In the arena and the Spire two in one fight come from level 26 on. Rivals and elites that carry one are weaker in numbers for it. A habit is a rule, not a stat: it must change whom one hits first, not how often one wins. A foe with a habit plays by it, too: the others keep a Ringleader alive, a Copycat counts what it may repeat.

### Team bonuses

| Bonus | Needs | Gives |
|---|---|---|
| Full Crew | All three roles | 8% on every stat |
| Kindred | Two members share an element | 8% attack |
| Small Fry | Three members that can still evolve | 14% on every stat |
| Set Up | One member leaves a status or a Mark that another makes use of | Every hit of the team may leave it too: 12% for each member that takes part. 8% attack when all three do |

Before a fight the server tells the player what the chosen team does together, from the same functions the battle uses (`GET /roster/scout`): bonuses, reactions, whom it hits hard among the foes that are known, what it lacks, and what anybody else would add or take away. It also names the one element that would complete a reaction. It is advice, never a rule: every team of one to three may go, a duel asks for three, and nobody stands beside another of its own species.

### Suggested teams

"Suggest a team" used to know one answer. There are eight ways to win, and each suggestion is built from what the player owns, for the foes at hand:

| Strategy | Idea |
|---|---|
| Even Keel | One of each role, few holes |
| First Light | Win before round three |
| Long Haul | Never fall, never hurry |
| Chain Work | One leaves it, another sets it off |
| Own Weather | Bring the sky you like |
| Not Your Turn | They never get to play |
| Full Bar | Everything for the next ultimate |
| Sleeper Watch | One big thing, read well |

- Each says what it is for, how to play it in three steps, what every member does there and why it was chosen, what holds it together, what it does well, what it fears, and who would make it better.
- Two can be laid side by side, and six can be kept under a name.
- **A dry run** sends any team through a dozen quick rehearsals against the foes at hand, with the real engine and a sensible player at the helm. It says how many were won, how long they took and who fell.
- No strategy is the best. `npm run sim -- strategies` has to show at least five of the eight winning somewhere no other wins better.

## Growth

- Level cap is star x 30, five stars.
- Arena enemies follow the stars and ability ranks of your team. Without that, a grown team won every arena fight in four rounds.
- Duplicates give the first two extra stars, then shards, and always 2 echoes for the family. The last two stars cost 160 and 360 shards.
- Eight temperaments shift one stat up and one down by 10%.

**Stars.** Each one raises the level cap and makes a Familiar 4% stronger. From the third on it also brings something one can feel:

| Star | Level up to | Also |
|---|---|---|
| 2 | 60 | |
| 3 | 90 | **Steady**: its role passive is a tenth stronger |
| 4 | 120 | **Practised**: its ultimate is 6% stronger |
| 5 | 150 | **Radiant**: its signature is back one round sooner after the first use, and it shines |

**Ability ranks.** The numbers of an ability grow 8% with each rank, durations and Guard do not. Two of the ranks add something new. What a card says is what happens: the card shows the numbers the engine uses.

| Rank | Costs | Brings |
|---|---|---|
| 2 | 40 dust | Stronger numbers |
| 3 | 120 dust | Stronger numbers, and a new touch: something small and useful by kind of ability |
| 4 | 240 dust, 2 echoes | Stronger numbers |
| 5 | 400 dust, 4 echoes | Stronger numbers, and its mastery: an effect written for that ability |

Before every upgrade the player sees each number now and after, and what opens.

**Echoes** belong to a family. A duplicate leaves 2, raising somebody 3, a trial 2, each new affinity rank of a member 1, and a night of Old Songs at the mill 1. They pay for ranks 4 and 5 and for the great evolutions.

**Mastery** counts all echoes that a family ever earned, and spending never lowers it:

| Rank | Earned | Gives the whole family |
|---|---|---|
| Familiar Face | 2 | Its rings glow 10% wider at the hollows |
| Old Tricks | 5 | Ability ranks cost a fifth less dust |
| Second Nature | 9 | Its role passive is a fifth stronger |
| Quick Study | 14 | Learns 25% faster everywhere |
| House Crest | 20 | A crest on its card, and 10 Momentum at the start of a fight, once per team |

Stars, mastery and perks count for nothing in duels.

## Evolution

Evolving is a choice, never automatic, and it follows from how a driftkin was played. It keeps its level, stars, temperament, ranks and memories. Stats change, and with them often the role, the elements, the signature and the trait. The hidden forms bring a whole new kit.

- **Raising is worth something of its own.** The hollows give young forms and kinds without a line. Whoever was raised wears the mark *Raised by you*, brings its bond, ranks and memories along, and earns 3 echoes for its family. Luck gives you somebody ready. Raising gives you somebody who knows you.
- **Paths.** Some driftkin have one, some have two, some never change. All of them are in `src/content/evolutions.ts`. Twelve forms cannot be met in any other way: the ten branches of the old lines, Nyamelody and Nyumbra.
- **Needs** are small and personal for the first two stages: level, dust, a keepsake, the rank of the signature, a memory, how many kinds of an element you befriended, an island finished, hidden places found, a floor of the Spire.
- **Memories.** Each driftkin remembers what it did in fights: wins, knockouts, Guards broken, health given, hits taken, foes poisoned, chilled or put to sleep, reactions, wins in a certain weather, long fights, and the times it was the last one standing.
- **Keepsakes** come from the Wardens and the hidden places, one kind for each island.
- **Finding out.** Every path shows a whisper, and each need a hint without a number. The number appears once the driftkin has come some way, and the form stays a dark shape until the path is ready or the form was met. The server sends nothing else, so nobody can read ahead in the browser.
- **Before choosing**, the player sees every stat and ability that would change.
- **Staying small is fine.** A driftkin that can still evolve deals more damage to foes of a higher tier (Pluck) and earns 25% more EXP, and three of them together get a team bonus (Small Fry). Neither works in duels.

### The great evolutions

Tier 6 and up is a long friendship. Such a path keeps the conditions that were written for it, and asks for more:

| | Into tier 6 | Into tier 7 (Rotinoo, Telescopard, Nyumbra) |
|---|---|---|
| Level | 36 | 42 |
| Bond | Friendly | Close |
| Deep Amber | 1 | 3 |
| Echoes of its family | 3 | 6 |
| Trial | yes | yes, with a vow of its own |

**Deep Amber** comes from the first win over each Warden and each Sleeper depth, the restless Sleeper of the week, the bosses of the Spire the first time, and one weekly goal.

**The Reflection.** Before a great change a Familiar meets what it could become: its own later form, seen in still water, grown strong. It has to be there itself, and two friends may come along. What stands in the water is written for each of the 26 forms (`content/tales/trials.ts`). Winning is not enough. Each trial has a **vow** about how one wins:

| Who it becomes | Vow |
|---|---|
| Tanker | *Nobody falls.* All three stand at the end |
| Combat | *Its own hands.* It lands the last blow itself |
| Support | *Everybody whole.* The team ends above half of its HP |
| Nyumbra | *Swallow the dark.* It swallows 4 effects and lets them out before it wins |
| Rotinoo | *Let it rise.* The fight reaches round 6, and nobody falls |
| Telescopard | *Eyes on it.* Three foes fall while Marked |

A trial costs nothing, can be tried as often as one likes, and is always fought by hand. A broken vow says when it broke and what would have kept it.

## Affinity

A driftkin that joins becomes a **Familiar**, and affinity says how close the two of you are. Each Familiar has its own.

Three promises, and the game says them out loud:

- Affinity **never raises stats**. It unlocks looks, voices, scenes and stories. The one exception belongs to Cupidkodok, is small and capped, and is off in duels.
- It **never goes down**. A missed day costs nothing.
- It **cannot be ground out**. An act counts once a day for each Familiar. After that it still gets an answer, only no points.

| Rank | From | Brings |
|---|---|---|
| Wary | 0 | |
| Curious | 20 | Its favourite food, more to say |
| Friendly | 60 | An emote (also in fights), a second idle |
| Close | 130 | An accessory, the first scene |
| Devoted | 240 | A greeting, another voice, an errand of its own |
| Soulbound | 400 | A skin, the last scene, the last page of the Almanac, a gold frame |

**Ways to grow it.** Seven acts: pet, feed, play, talk, rest, give a present, practise. Up to three wishes a day, worth three times a plain act. Fights won together (the first five of a day count for more), landing on its home island, its errand, and each scene once. An errand that asks for a kind of care counts one act a day, so it is done over several days and never in one sitting.

**Tastes.** Every family has a favourite food and present, an act it loves and one it cannot stand. The player finds these out by trying, and they are written down.

**Mood** is worked out from the hour, its nature, its last fight and when it last ate. There is nothing to keep up.

A Familiar keeps its affinity, looks and memories when it evolves.

### Natures

| Nature | On an expedition, as the leader |
|---|---|
| Playful | Once, a bad turn at an event is played again |
| Shy | Foes start the first wild fight with less Guard |
| Curious | Sees one place further, and stops near something hidden |
| Sleepy | The team gets some health back at places without a fight |
| Mischievous | Brings an extra treat from every find |
| Protective | Heat and accidents cost half as much health |
| Affectionate | The team gains half as much affinity again |

## The Cove

Where Familiars live, and the first place a new player sees. Up to six of them are there: the team first, then whoever is closest. It has four corners. The shore is open from the start, and Drybell, Lanternmire and the Kiln each open one more.

Every spot gives a treat once a day. What it holds is worked out from the player and the date, so asking twice changes nothing.

**Tide events** take turns, one a day, the same for everybody: Lantern Night, Gull Raid, Fog Bell, Market Day and Falling Stars. Each changes the light, the sound, what the spots hold and which acts mean more.

## Missions with somebody at the end

Two Familiars cannot be drawn, met or offered as a partner. They are earned.

- **TBoy** lies in the harbour mud after Drybell. He joins once his bell, his lamp and his rope are found. His missing U is on Kiln Atoll, and evolves him.
- **Cupidkodok** comes after Lanternmire. Four Wardens each hid a letter in a place nobody goes. Read them at a hidden pool, with a Close Familiar beside you.

Finds only turn up while their mission is on the board, so nobody carries around a thing without a reason.

## The guide

A new player gets one new thing at a time, by doing it. The steps and what each opens are in `content/journey.ts`, and nothing else decides it. One table gates every route on the server and every page in the browser. A locked page says what opens it.

| Step | The player | Opens |
|---|---|---|
| Ashore | looks at three things on the beach | the Cove |
| Somebody There | chooses one of three driftkin | the first partner |
| Something in Common | pets it and feeds it | care |
| Drybell Landing | wins a first fight | harbour, adventure |
| A Second Friend | befriends another | encounter, collection |
| Written Down | collects a reward | journal, almanac |
| What It Would Like | reaches Curious with anyone | wishes and presents |
| Three Hooks | has three kinds | |
| Ropes and Chalk | wins a practice fight | arena |
| Whoever Has the Rope | beats Tollgrim | |
| Further Out | reaches a camp on Lanternmire | evolution, the Spire |
| After that | | duels, High Stakes, tide events, the Tide Mill |

And later, one at a time:

| When | Opens |
|---|---|
| 30 fights won | The first mate, in fights |
| Lanternmire is finished | The Sunken Stair |
| 24 kinds befriended | Calling: the first mate searches for you |
| Kiln Atoll is finished | The Broken Orrery |
| The first friend is ready for tier 6 | Its trial |

What is open stays open. Every lesson can be read again in the Journal.

## The Almanac

One page for each driftkin, each Warden beast and each Sleeper, in chapters by element. A page opens in steps, by knowledge:

| Step | Reached by | Opens |
|---|---|---|
| Unmet | nothing | A dark shape and a rumour of where it lives |
| Sighted | Meeting it | Name, portrait, elements, habitat |
| Befriended | Befriending it | Origin, nature, abilities, trait, growth |
| Trusted | 10 wins together, or level 20 | What makes it special, and a first secret |
| Kindred | 30 wins together, or 3 stars and level 30 | The second secret and a gold seal |

Warden beasts cannot be befriended, so their steps count wins against them, on the island or in the Spire.

Befriending 10, 25, 40, 55, 70 and more pays once each, up to everybody who lives above water. Only the last one needs the three that come through missions. Unknown names, texts and pictures never leave the server.

## The three hollows

The sound of the sea went into hollow places when the tide stopped, and driftkin gather round them. Searching happens at three of them. Each has its own guests, its own look and one habit.

| | The Reed Hollow | The Sunken Stair | The Broken Orrery |
|---|---|---|---|
| Where | The home shore | Under Lanternmire | A cliff of the Vane, above the clouds |
| Opens | With the guide | Lanternmire is finished | Kiln Atoll is finished |
| At home | bloom, stone, ember, venom, and the young of everybody | tide, frost, gloom | gale, spark, lumen |
| Habit | **Patience.** Everybody stays for one more attempt | **Two shadows.** Two guests of the same tier rise, and you call one | **The lens.** Point it at gale, spark or lumen, and guests of that element come 2.5 times as often within their tier |
| Rings | As they always were | Slower, with one more long ring from tier 3 | Faster and closer together, a little wider |
| Tier 6 and up | 4% | 7% | 8% |

- **Only the young come.** A hollow calls young forms and kinds without a line. Every search has a small chance (0.8 to 1.2%) to bring somebody **grown** instead: a later form of a line that lives there, at the level its evolution asks for, with a show of its own. Branches and Nyumbra never come. They are only ever raised.
- No habit changes how often a tier comes. Habits decide who it is, or how long it stays.
- **A friend vouches.** If somebody of its family is in your crew the chance is 15% better, and 5% more for each affinity rank of the closest one. The rings glow wider, too.
- Kinds you have not befriended come 1.5 times as often within their tier, so a full crew does not hide a new face. Each week one family per hollow is **passing through** and comes three times as often.
- Once a day each hollow has something to find: a treat, a page to read or a little dust, and a line about the place. At the Stair and the Orrery those lines add up to something (`content/tales/hollows.ts`).
- The promise after 30 searches counts across all three.

**Rings explain themselves.** Three zones, told apart by colour, shape and word: gold is Perfect and counts fully, green is Good and counts half, purple means not yet or too late, and a touch there is a miss. False rings are purple all the way, with thorns. The first lesson is played, not read.

## Encounters

- Three hollows, each with its own guests, rings and habit: [WILD_SHORES.md](WILD_SHORES.md) has the pools and the numbers. Later forms come rarely, and grown.
- One guest at a time. A search costs one Search, or bait scattered on the sand, which also steers who comes.
- Offer bait, then make the **approach**: rings close on the guest, and a touch in the glow brings it nearer. Each nature moves its rings in its own way. Rarer guests ask for more, never for faster fingers: long rings that are held from tier 5, a second verse from tier 6. Three Perfects in a row forgive one miss. Good hands are worth up to two and a half times the chance of idle ones.
- A guest can say no four times up to tier 4, three times above, and once more at the Reed Hollow. Each refusal makes it trust you 25% more. After the last one it leaves, and leaves dust and a **trail**: it may come back sooner, and then it knows you.
- From the 15th search without a tier 6 or higher the chance of one climbs, and the 30th brings one for certain. Tiers 6, 7 and 8 first come to captains who have befriended 6, 14 and 24 kinds.
- The odds screen reads the same table the server rolls, and before each offer the page shows the least and the best chance.
- The hollows remember every visitor and what became of them.
- Kinds that only join by their own story never come to a hollow.

The meeting may be as grand as it likes, but it never lies:

- The spiral over the hollow climbs one colour for each tier and stops at the true one. It never hints at more than came, and a guaranteed guest skips the colours that were never possible.
- Only the tier is told early. Element and name stay hidden until the guest steps out.
- The beats before an answer follow the tier and the published chance, never the answer. Bait with 100% has none.
- Whoever joins gets a scene as great as its tier, and then a plate with its gems, name, ultimate and worth. [DEEP_WATER.md](DEEP_WATER.md) has the rings, the seconds and the chances.
- A refusal has no sad theme, no "almost" and no countdown. It shows the old chance and the better one. Whoever leaves for good looks back once and leaves its trail lit.
- Length follows rarity. Tier 1 takes about one second, tier 4 two, tier 6 five, tier 7 eight and tier 8 thirteen. Somebody met before takes about two thirds of that. Every arrival can be skipped, the rare ones in two taps.
- A duplicate says exactly what it brought: a star up to the third, shards after that, and dust and 2 echoes each time.
- Guests are alive while they wait. Each looks round, fidgets and calls by its own nature, sulks after a refusal, and walks off to the harbour once it has joined.

## The Tide Mill

A mill on the harbour wall that ran on the tide. The tide stopped, so Familiars turn the wheel, and learn something while they do. It opens when the guide is finished.

| Program | Takes | Gives | From mill level |
|---|---|---|---|
| The Wheel | 1, 4 or 8 hours | Experience | 1 |
| Harbour Errands | 4 hours | Treats, dust, sometimes a page to read. An element is wanted each day and gives half more | 2 |
| The Old Songs | 8 hours | 1 echo of its family, a little experience | 3 |

The mill has five levels, paid with dust and a few keepsakes. They bring places (one to four), the programs, and in the end a fifth more or a fifth sooner.

- Whoever works there is away: no fights, no expedition, no Spire. It can be called home at any time, and keeps the experience of the time it was there.
- **Nobody learns more at the mill than you could show them.** Experience stops at the level of the strongest Familiar outside the mill. The bench catches up here, and the front is won in fights.
- Two at the wheel who share an element learn 10% faster.
- Everybody comes home with a line about how it was (`content/tales/mill.ts`).

**Things to read.** Drift Notes, a Ship's Log and a Captain's Memoir give experience to whoever is read to: 150, 700 and 3000. They come from errands, the hollows, goals, Wardens, the Spire and the Undertow. The same rule holds: reading lifts nobody above your strongest.

## The first mate

> The first mate only fights what you have beaten.

**In fights** it plays one turn after another, reads what everybody can read, and says why. It takes four orders: *Keep steady*, *Press on*, *Hold the line* and, after three Wardens, *Mind the beast*. Touching any card takes the helm back. By hand remain a Warden or a Sleeper depth for the first time, Spire floors above your best, High Stakes, trials, duels and drills.

**At the hollows** it can call for you. You choose the hollow, whom you hope for, the bait, how many searches and how much to spend. Its hands are Good on every ring and never Perfect, and the odds book says so. It stops for everybody new, for anybody grown, for the tier or the kind you named, and when a limit is reached. Whoever it stops for is still there, waiting for you.

## High Stakes

Replaces Extreme mode. The player wagers one team member before the fight. A loss, forfeit included, exiles it. Enemies are stronger and play smarter.

Two rules keep the risk real. Enemies match your **strongest** member's level, and the wager needs at least 80% of your strongest member's power. Without them, a level 90 creature carrying a level 1 wager won 91% of fights by pressing Attack. Pressing only Attack now wins 0 to 1%.

A Familiar that joined through a mission can fight there, but never be the wager. It cannot be drawn again, so losing it would close a story for good.

## Adventure

The Hollowtide Archipelago: the tides have stopped and creatures drift between islands. Juno Sable, a chart maker, is the recurring rival. Five islands, 67 places, each island opening when the one before is finished.

- An expedition walks a map of linked places: wild fights, a rival, an elite fight, events, camps, a hidden place and the Warden.
- HP carries over between fights, Resolve starts fresh in each. Camps restore HP, and any camp reached is a starting point later.
- A loss or forfeit ends the expedition. Nothing earned is lost.
- The first clear of a place pays once per player. Repeats pay a little dust, once per expedition.
- Events show their odds before the choice. Finds can be rolled again on each expedition, and always sit behind a fight.
- Hidden places are not sent to the browser until discovered.
- A friend met on the way can join a running trip, rested, as long as the team has room and no fight is on. Nobody can be swapped out.
- The first two places of Drybell suit whoever arrives new: one unevolved striker for each of the team, with a weak spot the team can hit and no answer to it, felled by about six plain attacks. A grown team meets the usual driftkin of the shore.
- Wild fights never outnumber the team, and are 20% weaker against one driftkin and 10% weaker against two. The rival, the elite and the Warden always bring three.
- Nine places have their own weather, told before the fight.
- Creatures on an expedition or a climb cannot evolve until it ends, because the team was checked when it set out.
- Arena battles stay open during an expedition.

| Island | Levels | Travel rule | Warden and rule |
|---|---|---|---|
| Drybell Cay | 2 to 9 | None, it teaches the map | Tollgrim, **Tolling Bell**: every 3 rounds a hit of 20% max HP on the team that also Muffles it for a turn, barriers absorb the hit |
| Lanternmire | 10 to 18 | **Fog**: only places next to you are known. Lamps light a stretch for good | Murkmother, **Creeping Spores**: poisons your healthiest member each round and heals from it |
| Kiln Atoll | 19 to 28 | **Heat**: every place adds heat. At 6 each step costs 15% HP. Springs and camps cool you | Slagmaw, **Forge Cycle**: molten takes 35% more damage, tempered takes half |
| The Vane Stacks | 29 to 38 | **Wind**: bridges hold in an east or a west wind, three vanes turn it | Vanegloria, **Turning Wind**: every 2 rounds the wind turns, and in a headwind the slowest act first |
| The Standing Sea | 39 to 50 | **Seals**: any three of four seals open the door, in any order | Thalassar, **Held Tide**: the water rises 2 a round and breaks at 6, weakness hits push it back |

Each Warden's countdown or state is always on screen, and each one changes when its beast drops to half HP.

A finished island gets a new line on the sea chart. After Thalassar the harbour itself changes: the water is back, and boats float where they lay in the mud.

## The Undertow

Five Sleepers, one under each island, for whoever finished the guide and the island above. A dive is one fight against something ten times the size of the team. It costs nothing, and a defeat loses nothing.

| Sleeper | Levels of its depths | What it asks | What answers it |
|---|---|---|---|
| Harrowhull | 11, 27, 46 | Whom does the anchor hang over? | That one Guards. Break the arm that covers it, and its health is open |
| Axolullaby | 20, 34, 49 | Can you stop repeating yourself? | Attack, Guard, skill and ultimate are four kinds of moves. Three different ones in a row put a lamp out, the same twice lights one. All lamps lit, and it says good night |
| Fugurnace | 30, 41, 52 | Can you wait? | Its glass keeps two thirds of every hit out, until it breathes in and takes almost double. 18% of its health in that one breath, and it bursts |
| Tempesteel | 40, 48, 56 | Whose turn is it when lightning strikes? | It always goes last. Each Guard moves the bolt on by one turn, and on its own turn it brings the eel down until it is up again in the next round. Then the clouds stay empty for two rounds, and it hits 35% harder itself |
| Horologgerhead | 50, 55, 60 | What will still be done when the clock strikes? | Every four rounds all health is what it was, and a fallen friend is back, once each. In the round before, each hit takes 1 more Guard off. A broken Guard stops the clock |

- **Three phases.** At two shares of its health it can be pushed no further in one blow. The scene and the weather change and the rule gets a second half: a dream that says back your last skill, a glass bubble round one of you, a fight in the clouds, a new sky every round. The team gets 15 Momentum and 1 Resolve.
- **Tells.** A great move is raised a turn before it lands, says what helps, and shows how far the answer has come. The right answer breaks the Guard at once.
- **The answer lasts.** A Sleeper that is Broken stays so past the edge of a phase. Is it answered on its own turn, or with fewer than two of the team left to strike before its next one, then it stays down through that turn too.
- **Nothing out of the blue.** A blow without a warning takes 60% of somebody's max HP at most, before luck. The name of the next move, and how dangerous it is, always stands beside the boss.
- **Fair.** Everything that is coming is on screen before it matters. After a defeat the game names what cost most and what helps against it, or says that levels are the reason. One more note is filled in.
- **Rewards.** First win at each depth: a dream joins as a Familiar, its flag, a gilded flag. Three feats each ask for another way to win. Later wins pay a little Dust and Shards, about as much as two arena wins, so nobody has to grind there.
- **Restless.** Each week one Sleeper that you have beaten wakes again with a twist (no moon, thin ice, heavy air and others), another one each time its turn comes round, and pays 5 draws, a Pearl Lure, 15 Shards and 60 Dust once.

What a player gets out of knowing the rule is measured with `npm run sim:sleepers`, see Balance.

## Journal

Missions read counters the server keeps while you play. Every claim pays once.

- **Story** (16) and **side** (15) missions, given by the people of the islands.
- **Daily**: three of ten a day, worth a little more than two arena wins. **Weekly**: three of nine a week, worth about nine, always with one Moon Charm.
- **Achievements**: 29 ladders in combat, exploration, collection and the Spire. The last step of a ladder can give a title, 18 in all, shown on your plate and the leaderboard. Seven of them ask for another team or another way to win: many different winners, no Support, one element, three natures, two reactions in one round, every foe Broken at once, habits answered.

## The Drowned Spire

An endless tower in weekly seasons. Everyone climbs the same floors that week, so the leaderboard is fair.

- Three enemies per floor, an elite every 5th floor, an Echo of a Warden beast with its rule every 10th.
- Nine themes (Family Dinner, The Sickroom, All Teeth and others) rotate, never twice in a row, and are named before you climb.
- HP carries over. 12% HP comes back after a floor, all of it after a boss. The fainted stay down.
- After each floor you choose one of three boons out of sixteen: care, might, or a bargain with a price.
- Checkpoints every 5 floors. Starting high gives the boons and the round count of an average climb, so it is no shortcut on the board.
- Milestones at 10, 20, 30, 50, 75 and 100. Ranking: highest floor, then fewest rounds, then who was first.

| Team level | 10 | 20 | 40 | 60 | 100 | 150 |
|---|---|---|---|---|---|---|
| Median floor, sensible | 9 | 19 | 36 | 55 | 86 | 114 |
| Median floor, attack only | 1 | 3 | 12 | 21 | 37 | 57 |

## Duels

Live 3v3 against another player, with the same rules as every other battle.

- **Everyone is equal.** All driftkin fight at level 50, skill rank 1, one star, plain temperament, and every species is scaled to the same total strength. Forms that can still evolve usually get 4% more, because their signatures are simpler. Twenty of them get their own measured amount, from 7% less (Tonicat) to 25% more (Yaklet), so that every form is worth picking. Levels, stars and rarity give nothing. The choice of three, and the turns, decide.
- **What you see of the other side**: health, guard, conditions, element, role and the skills already used. Unused skills, chosen commands and the next move stay hidden.
- **Clock**: 45 seconds a turn. After a command at least 20 seconds remain. When time runs out the driftkin defends, and three missed turns in a row lose the duel.
- **Round 15** ends it in favour of the healthier side. Speed ties go to each side in turn, round by round.
- **Lost connection**: 60 seconds to return to the exact same battle, while the turn clock runs on. After that the other player wins. If both are gone, the duel counts for nobody.
- **Ranked** pairs players by rating (from 1000, Elo with steps of up to 32). The accepted gap starts at 100 and grows by 10 a second. Players who already met today are only paired again after 30 seconds of waiting.
- **Friendly** duels start with a six-letter code or a call to a friend. They move no rating and pay nothing.
- **Friends** are added by name and have to accept. Friends see each other's rating, level and whether they are here.

Prizes: a win pays a Search, 2 Shell and 25 dust. A loss that was fought to the end pays a Reed and 8 dust.

**Why trading wins does not pay.** Only the first ranked duel between two players each day moves rating and pays. A player is paid for five duels a day at most, and nothing is paid before round 3 or to someone who quits. Duels give no experience and count for no mission.

## Economy

Two searches for an arena win, one or two at a place seen for the first time, the rest from missions and milestones. Bait comes at about 1.75 for each search. Measured with six bots that play the whole game (`npm run bots -- 3 130`, twice):

| After fights | Team level | Kinds befriended | Searches used |
|---|---|---|---|
| 0 to 9 | 1 | 8 of 116 | 8 |
| 10 to 19 | 21 | 36 | 114 |
| 20 to 29 | 31 | 48 | 168 |
| 30 to 39 | 36 | 52 | 197 |
| 40 to 49 | 43 | 53 | 226 |
| 60 to 69 | 49 | 56 | 276 |
| 110 to 119 | 66 | 58 | 428 |
| 120 to 129 | 70 | 57 | 449 |

Searching alone ends at about 58 kinds. The bots evolve one or two Familiars and never go for a trial, so half of the Almanac stays open for them on purpose: it belongs to raising. Two to eight finds of a whole career came grown.

The main team has about three and a half stars in Lanternmire, four on the Kiln and the Vane Stacks, and the fifth at the end of Stillwater or in the Spire. The last two stars cost 160 and 360 shards. At 120 and 240 the team was finished on the Vane Stacks, and the bots ended with 2600 shards and nothing to spend them on.

The bots finished every island and then climbed the Spire up to floor 59. They won 91% of 803 fights and 86% in the arena, and beat the Wardens in 75 to 100% of tries. At the end, after about 465 searches, a player who scatters spare bait has 15 left, one who never does 150. In the old game it was 261, with no way to use them.

## Balance

Measured with `npm run sim` on the finished Wild Shores, with all 116 forms, ability ranks and stars. Targets: normal fights last 5 to 7 rounds and Wardens 7 to 9, sensible play wins 85% or more of normal fights and 55 to 75% against Wardens and in High Stakes, pressing only Attack fails where it matters.

Three kinds of player are simulated. **Attack only** never uses anything else. **Biggest number** takes the ability with the most damage and gives no commands. **Sensible** sees what is coming and answers it. The distance between the last two is what thinking is worth.

Arena, `npm run sim -- growth 150`, one of each role. "Best" is a team of the three strongest of each role:

| Mode | Team | Attack only | Biggest number | Sensible | Rounds | Sensible, best | Rounds |
|---|---|---|---|---|---|---|---|
| Normal | Level 8, new | 13% | 71% | 95% | 5.8 | 97% | 5.8 |
| Normal | Level 20, 2 stars | 11% | 64% | 95% | 5.6 | 97% | 6.0 |
| Normal | Level 35, 3 stars | 7% | 56% | 93% | 5.7 | 96% | 6.1 |
| Normal | Level 60, 5 stars | 0% | 52% | 89% | 5.6 | 93% | 6.0 |
| High Stakes | Level 8, new | 1% | 22% | 65% | 8.4 | 60% | 8.5 |
| High Stakes | Level 20, 2 stars | 0% | 22% | 67% | 8.0 | 68% | 8.7 |
| High Stakes | Level 35, 3 stars | 0% | 23% | 64% | 8.2 | 61% | 8.5 |
| High Stakes | Level 60, 5 stars | 0% | 15% | 60% | 7.5 | 59% | 7.5 |

The strongest three win 2 to 4% more normal fights than any three, and none more in High Stakes, because the foes are chosen to match. A plan is worth more. `npm run sim -- synergy 800` sends teams built around one idea against equal teams without one:

| Idea | Wins | Reactions a fight |
|---|---|---|
| Wildfire | 52 to 55% | 1.7 to 1.9 |
| Shatter | 54 to 57% | 1.9 to 2.0 |
| Conduct | 59 to 62% | 1.4 to 1.5 |
| Flashpoint | 53 to 54% | 1.4 to 1.5 |
| Rude Awakening | 53 to 54% | 1.1 to 1.2 |
| Smoke and a match: smog that somebody lights | 68% | 2.3 |
| Down the wire: shocks that travel | 66% | 0.1 |
| Poison garden | 61% | none |
| Good throw, Nothing to be upset about, Asleep at dusk | 59% | 0.6, 0.8, 1.5 |
| Under a Thunderhead, It meant to do that | 57% | 0.5, 1.4 |
| Burning kiln, Eyes on one | 55% | 1.2, 0.3 |
| One held breath, Shield and glass | 54% | 0.4, 1.1 |
| Wall and sharpshooter, First and last | 53% | 0.7, 0.5 |
| The pack, Bedtime | 52% | 0.1, 0.7 |
| A tune nobody interrupts, What might have been | 51% | 0.6, 0.4 |
| Bread for everyone, After closing time | 50% | 0.8, 1.8 |
| Spring Tide, Cold blood, Wake it when it matters, Two on a string | 49% | 0.2 to 1.0 |
| Fire put out twice | 48% | 0.5 |
| Nothing gets through: glass, threads and somebody who will not fall | 47% | 1.3 |
| Saved for later, The band marches | 46%, 45% | 0.5, 0.8 |

Two ideas stand out at 66 and 68%. Both need three certain kinds and fall apart when one of them goes, and in duels other trios of the same families win 45 to 64%, so they are left as finds. The ones at the foot are pretty ideas that a bot cannot turn into wins. Glass and threads catch parts of the same hit, so the second one adds less than a second attacker would.

Weather, `npm run sim -- weather 800`, a crew that likes it, under it and under a clear sky: Spring Tide 56 and 53%, Overgrowth 51 and 44%, Kiln Heat 53 and 49%, Long Dusk 50 and 44%, Thunderhead 54 and 52%. Each is worth bringing, none decides a fight.

Habits, `npm run sim -- quirks`, sensible play at level 30. "Falls first" is how often the one with the habit is the first to go, for a player who knows the habit and for one who does not:

| Habit | Wins | Falls first, known | Falls first, not known | Another move than usual |
|---|---|---|---|---|
| None | 96% | | | |
| Hothead | 94% | 49% | 44% | 2% |
| Ringleader | 92% | 58% | 36% | 7% |
| Bodyguard | 89% | 56% | 48% | 15% |
| Coward | 95% | 37% | 33% | 1% |
| Hoarder | 95% | 20% | 15% | 3% |
| Copycat | 92% | 36% | 39% | 10% |

A habit costs 1 to 7% of normal fights, and asks for another move in up to one turn of seven. The one who always takes the biggest number loses up to 10% to it.

Islands, `npm run sim -- islands 60` to 150, a team one level under the fight, grown as far as bots are by then:

| Island | Wild fights, sensible | Rival and elite, sensible | Warden, sensible | Warden, biggest number | Warden, attack only |
|---|---|---|---|---|---|
| Drybell Cay | 98 to 100%, 3 to 5 rounds | 78 to 92%, 5 to 8 | 87%, 8 rounds | 55% | 3% |
| Lanternmire | 90 to 100%, 5 to 6 | 90%, 7 to 8 | 67%, 9 | 18% | 0% |
| Kiln Atoll | 89 to 100%, 6 | 73 to 74%, 6 to 7 | 55%, 8 | 10% | 0% |
| The Vane Stacks | 95%, 4 to 6 | 77 to 85%, 5 to 6 | 60%, 8 | 15% | 0% |
| The Standing Sea | 92 to 98%, 5 to 6 | 77 to 83%, 5 to 7 | 72%, 9 | 10% | 0% |

One level over the fight adds 5 to 13% against a Warden.

First fights at level 1, `npm run sim -- newcomers`, sensible play: every starter wins 95 to 100% of the very first fight and 80 to 100% of the second, in 3 to 7 rounds, alone or with friends. Before the foes were chosen to suit the team, a Tanker or Supporter alone needed 10 to 21. Pressing Attack alone wins 60 to 100% of the first fight, and 7 to 13% of the second one with three.

Sleepers, `npm run sim:sleepers`, 200 fights each, a team of the level of the depth. "Knows" plays by the rule, "sensible" is good play that has not understood it:

| Sleeper | Depth | Attack only | Biggest number | Sensible | Knows |
|---|---|---|---|---|---|
| Harrowhull | 1, 2, 3 | 0% | 18, 9, 4% | 66, 67, 62% | 82, 75, 74% |
| Axolullaby | 1, 2, 3 | 0% | 27, 26, 22% | 57, 52, 46% | 85, 76, 76% |
| Fugurnace | 1, 2, 3 | 0 to 1% | 36, 19, 13% | 79, 69, 61% | 81, 73, 66% |
| Tempesteel | 1, 2, 3 | 0% | 1, 1, 0% | 61, 41, 33% | 100, 99, 93% |
| Horologgerhead | 1, 2, 3 | 0% | 26, 19, 14% | 77, 69, 63% | 80, 75, 64% |

They take 10 to 18 rounds. For Fugurnace and Horologgerhead "sensible" already sees when to strike, so knowing adds little for a bot. A person has to find that out.

The first mate, `npm run sim:mate`, 150 fights each. Wins, rounds of a won fight, and the health the team has left:

| Fight | Sensible | Keep steady | Press on | Hold the line | Mind the beast |
|---|---|---|---|---|---|
| Arena, normal | 93%, 5.9, 80% | 93%, 5.8, 79% | 94%, 5.7, 76% | 92%, 6.7, 82% | 93%, 6.3, 83% |
| Islands, wild | 97%, 5.0, 79% | 93%, 4.9, 80% | 94%, 4.6, 75% | 97%, 5.7, 80% | 95%, 5.2, 80% |
| Islands, elite | 81%, 4.7, 65% | 82%, 4.7, 68% | 81%, 4.3, 64% | 77%, 5.0, 69% | 78%, 4.9, 70% |
| Wardens, all five | 71%, 8.1, 59% | 70%, 8.1, 60% | 71%, 7.8, 55% | 72%, 9.0, 63% | 72%, 8.4, 61% |
| Sleepers, depth 1 | 69% | 75% | 71% | 73% | 86% |
| Sleepers, depth 3 | 62% | 62% | 64% | 65% | 81% |

In ordinary fights all four win about as often. *Press on* is the quickest and *Keep steady* hardly slower, with more health left. *Hold the line* takes the longest, brings the team home healthiest and wins a little more often against Wardens. *Mind the beast* is made for Sleepers: a bot that knows their rules wins 83% and 78% there. A decision takes about a millisecond.

Duels, `npm run sim -- duels 1200`, one of each role, two equal bots that play well and hide their plans:

| Teams | First side wins | Rounds | Decided by the round limit |
|---|---|---|---|
| The same team twice | 54% | 10.2 | 18% |
| Any teams | 47% | 9.3 | 12% |
| Tier 6 and up against tier 1 to 3 | 49% | 9.5 | 11% |

Over 1200 duels each, all 95 forms win 44 to 58% against other families (`npm run sim -- forms 1200`). Lowest are Hedgerow, Mosshenge, Bogre and Nudibrute at 44 to 45%, highest Inkeeper, Kilnadillo, Cragnaw and Tortock at 57 to 58%. The shield line of Brinepup lost ten points when bots learned to see who stands in front of whom, and got a stronger oath for it. One ability carries Inkeeper: without Ink the Windows it wins 33%. Two forms of one family can still counter each other: Sporrow beats Toadstork in 84% of duels and Stormanta beats Kitelet in 79%, mostly because of their elements. **Measure this again after every change to a kit.** The first version of the 57 ultimates had moved the forms apart, 38 to 59%, and nothing else showed it.

Every ability is worth using (`npm run sim -- abilities 1000`): a team that may not use one of them wins less than half against its twin, or about half where the difference is smaller than 1000 duels can show (up to 52%).

"Sensible" is a bot that sees everything and rarely errs. People will win less.

**Open points**
- The first fight of Drybell is short and easy, on purpose, for new players.
- Several fights in a row without a camp are much harder than the table, which starts each fight at full HP. The map warns when the team is worn out.
- A driftkin alone in the arena meets one foe, and wins 77 to 88% with good play.
- Teams built around a wall or a certain weather set off few reactions. They win in other ways, but show the system less.
- Some gifts make little difference that bots can show: Thunderjack and Cupidkodok win 49% without theirs, Erminkle 50%, Vixtinguish, Kitelet, Snuffox and Inkeeper 50 to 51%, and TBoy 52% without its element skill. People may find more in them. Tumbleslate (42%) and Halcyora (46%) are clearly worse off without.
- A Bodyguard in High Stakes is the hardest habit. It stays above the lower end of the target, but not by much.
- About one duel in ten ends by the round limit, one in five between two equal teams.
- Duel numbers come from bots. The strength of single species between people is not measured yet, and prizes are a first guess.
- Someone with many accounts can still collect five prizes a day by beating each of them once.

## Not built yet

A seasonal track, a duel leaderboard.

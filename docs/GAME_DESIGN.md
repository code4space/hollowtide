# Game design

Pillars: readable tactics, every catch is useful, always a next goal, no way to pay.

Why battle, catching and rewards work the way they do now, with everything before and after, is told in [OVERHAUL.md](OVERHAUL.md).

Everything in the game is original: creatures, people, places, music and names. [WORLD.md](WORLD.md) is the reference for story and tone.

## Battle

Up to 3v3. The aim is that a team is chosen for what its members do **for each other**, not for the highest numbers.

### The round

- Speed decides the turn order each round. The order is shown, and some abilities change it.
- Foes show their next move. Guard, Taunt, Hide, Fog Jar and moving first are answers to it. A Broken or sleeping foe shows none, and if it wakes early it acts without warning.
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
| Ultimate | Every family line has its own, 57 in all, with its own scene and music |
| Gift | One rule that is always on, such as "Hits 45% harder while it is the fastest on the field". Every line has its own, and some evolutions change it |

45 gifts, each used by one line or one form. They all say when they work, so a player can build around them. All numbers of an ability grow 8% with each rank, durations and Guard do not.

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
| Spring Tide | tide, frost | Nobody can be burned |
| Kiln Heat | ember, stone | New barriers are 30% weaker |
| Thunderhead | gale, spark | Critical chance is 6% higher |
| Overgrowth | bloom, venom | Healing and poison are 30% stronger |
| Long Dusk | gloom, lumen | Statuses last one turn longer |

### Team bonuses

| Bonus | Needs | Gives |
|---|---|---|
| Full Crew | All three roles | 8% on every stat |
| Kindred | Two members share an element | 8% attack |
| Small Fry | Three members that can still evolve | 14% on every stat |
| Set Up | One member leaves a status or a Mark that another makes use of | Every hit of the team may leave it too: 12% for each member that takes part. 8% attack when all three do |

Before a fight the server tells the player what the chosen team does together, from the same functions the battle uses (`GET /roster/scout`): bonuses, reactions, whom it hits hard among the foes that are known, what it lacks, and what anybody else would add or take away. It also names the one element that would complete a reaction. A suggestion follows the same reckoning and says why. It is advice, never a rule: every team of one to three may go, a duel asks for three, and nobody stands beside another of its own species.

## Growth

- Level cap is star x 30, five stars.
- Arena enemies follow the stars and skill ranks of your team. Without that, a grown team won every arena fight in four rounds.
- Duplicates give the first two extra stars, then shards. The last two stars cost 120 and 240 shards.
- Dust upgrades skills (40, 120, 240, 400) and pays for some evolutions. Each rank makes everything an ability does 8% stronger.
- Eight temperaments shift one stat up and one down by 10%.

## Evolution

Evolving is a choice, never automatic, and it follows from how a driftkin was played. It keeps its level, stars, temperament, ranks and memories. Stats change, and with them often the role, the elements, the signature and the trait. The ten hidden forms bring a whole new kit.

- **Paths.** Some driftkin have one, some have two, some never change. There are 49 in `src/content/evolutions.ts`, and eleven forms cannot be met in any other way.
- **Needs** mix nine kinds: level, dust, a keepsake, the rank of the signature, a memory, how many kinds of an element you befriended, an island finished, hidden places found, and a floor of the Spire. The code also knows stars and a certain friend, which no path uses yet.
- **Memories.** Each driftkin remembers what it did in fights: wins, knockouts, Guards broken, health given, hits taken, foes poisoned, chilled or put to sleep, reactions, wins in a certain weather, long fights, and the times it was the last one standing.
- **Keepsakes** come from the Wardens and the hidden places, one kind for each island.
- **Finding out.** Every path shows a whisper, and each need a hint without a number. The number appears once the driftkin has come some way, and the form stays a dark shape until the path is ready or the form was met. The server sends nothing else, so nobody can read ahead in the browser.
- **Before choosing**, the player sees every stat and ability that would change.
- **Staying small is fine.** A driftkin that can still evolve deals more damage to foes of a higher tier (Pluck) and earns 25% more EXP, and three of them together get a team bonus (Small Fry). Neither works in duels.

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
| After that | | duels, High Stakes, tide events |

What is open stays open. Every lesson can be read again in the Journal.

## The Almanac

One page for each of the 90 driftkin and 5 Warden beasts, in ten chapters by element and one for the Wardens. A page opens in steps, by knowledge:

| Step | Reached by | Opens |
|---|---|---|
| Unmet | nothing | A dark shape and a rumour of where it lives |
| Sighted | Meeting it | Name, portrait, elements, habitat |
| Befriended | Befriending it | Origin, nature, abilities, trait, growth |
| Trusted | 10 wins together, or level 20 | What makes it special, and a first secret |
| Kindred | 30 wins together, or 3 stars and level 30 | The second secret and a gold seal |

Warden beasts cannot be befriended, so their steps count wins against them, on the island or in the Spire.

Befriending 10, 25, 40, 55, 70 and all 90 pays once each. Only the last one needs the three that come through missions. Unknown names, texts and pictures never leave the server.

## Encounters

- One guest at a time. A search costs one Search, or bait scattered on the sand, which also steers who comes.
- Offer bait, then make the **approach**: rings close on the guest, and a touch in the glow brings it nearer. Each nature moves its rings in its own way, and rarer guests are quicker. Good hands are worth up to two and a half times the chance of idle ones.
- A guest can say no four times up to tier 4, three times above. Each refusal makes it trust you 25% more. After the last one it leaves, and leaves dust and a **trail**: it may come back sooner, and then it knows you.
- From the 15th search without a tier 6 or higher the chance of one climbs, and the 30th brings one for certain. Tiers 6, 7 and 8 first come to captains who have befriended 6, 14 and 24 kinds.
- The odds screen reads the same table the server rolls, and before each offer the page shows the least and the best chance.
- The shore remembers every visitor and what became of them.
- Kinds that only join by their own story never step out of the reeds.

The meeting may be as grand as it likes, but it never lies:

- The spiral over the hollow climbs one colour for each tier and stops at the true one. It never hints at more than came, and a guaranteed guest skips the colours that were never possible.
- Only the tier is told early. Element and name stay hidden until the guest steps out.
- The beats before an answer follow the tier and the published chance, never the answer. Bait with 100% has none.
- A refusal has no sad theme, no "almost" and no countdown. It shows the old chance and the better one.
- Length follows rarity. Tier 1 takes about one second, tier 4 two, tier 6 five, tier 7 eight and tier 8 thirteen. Somebody met before takes about two thirds of that. Every arrival can be skipped, the rare ones in two taps.
- A duplicate says exactly what it brought: a star up to the third, shards after that, and dust each time.
- Guests are alive while they wait. Each looks round, fidgets and calls by its own nature, sulks after a refusal, and walks off to the harbour once it has joined.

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
| Tempesteel | 40, 48, 56 | Whose turn is it when lightning strikes? | Each Guard moves the bolt on by one turn. On its own turn it comes down, and stays down for a round |
| Horologgerhead | 50, 55, 60 | What will still be done when the clock strikes? | Every four rounds all health is what it was. In the round before, each hit takes 1 more Guard off. A broken Guard stops the clock |

- **Three phases.** At two shares of its health it can be pushed no further in one blow. The scene and the weather change and the rule gets a second half: a dream that says back your last skill, a glass bubble round one of you, a fight in the clouds, a new sky every round. The team gets 15 Momentum and 1 Resolve.
- **Tells.** A great move is raised a turn before it lands, says what helps, and shows how far the answer has come. The right answer breaks the Guard at once.
- **Fair.** Everything that is coming is on screen before it matters. After a defeat the game names the move that cost most and what helps against it, and one more note is filled in.
- **Rewards.** First win at each depth: a dream joins as a Familiar, its flag, a gilded flag. Three feats each ask for another way to win. Later wins pay a little Dust and Shards, about as much as two arena wins, so nobody has to grind there.
- **Restless.** Each week one Sleeper that you have beaten wakes again with a twist (no moon, thin ice, heavy air and others) and pays 5 draws, a Pearl Lure, 15 Shards and 60 Dust once.

What a player gets out of knowing the rule is measured with `npm run sim:sleepers`, see Balance.

## Journal

Missions read counters the server keeps while you play. Every claim pays once.

- **Story** (16) and **side** (15) missions, given by the people of the islands.
- **Daily**: three of ten a day, worth a little more than two arena wins. **Weekly**: three of nine a week, worth about nine, always with one Moon Charm.
- **Achievements**: 16 ladders in combat, exploration, collection and the Spire. The last step of a ladder can give a title, 15 in all, shown on your plate and the leaderboard.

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
| Median floor, sensible | 9 | 19 | 38 | 55 | 89 | 119 |
| Median floor, attack only | 1 | 3 | 13 | 19 | 36 | 56 |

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

Two searches for an arena win, one or two at a place seen for the first time, the rest from missions and milestones. Bait comes at about 1.75 for each search. Measured with bots that play the whole game (`npm run bots -- 8 130`):

| After fights | Team level | Kinds befriended |
|---|---|---|
| 0 to 9 | 1 | 8 of 90 |
| 10 to 19 | 17 | 42 |
| 30 to 39 | 30 | 56 |
| 50 to 59 | 43 | 63 |
| 100 to 109 | 60 | 69 |
| 120 to 129 | 64 | 71 |

The main team has almost three stars in Lanternmire, four on the Vane Stacks and all five in the Spire. Eleven kinds come only from evolving and three only from missions, so nobody fills the Almanac by drawing.

Eight bots finished every island and then climbed the Spire up to floor 68. They won 92% of 1078 fights and 91% in the arena, and beat the Wardens in 62 to 89% of tries. At the end, after about 410 searches, a player who scatters spare bait has 14 left, one who never does 130. In the old game it was 261, with no way to use them.

## Balance

Measured with `npm run sim`. Targets: normal fights last 5 to 7 rounds and Wardens 7 to 9, sensible play wins 85% or more of normal fights and 55 to 75% against Wardens and in High Stakes, pressing only Attack fails where it matters.

Three kinds of player are simulated. **Attack only** never uses anything else. **Biggest number** takes the ability with the most damage and gives no commands. **Sensible** sees what is coming and answers it. The distance between the last two is what thinking is worth.

Arena, `npm run sim -- growth 600`, one of each role. "Best" is a team of the three strongest of each role:

| Mode | Team | Attack only | Biggest number | Sensible | Rounds | Sensible, best | Rounds |
|---|---|---|---|---|---|---|---|
| Normal | Level 8, new | 20% | 79% | 95% | 5.8 | 99% | 5.2 |
| Normal | Level 20, 2 stars | 13% | 75% | 95% | 5.8 | 98% | 5.2 |
| Normal | Level 35, 3 stars | 7% | 68% | 94% | 6.0 | 98% | 5.3 |
| Normal | Level 60, 5 stars | 3% | 62% | 91% | 6.0 | 96% | 5.6 |
| High Stakes | Level 8, new | 1% | 20% | 64% | 8.8 | 73% | 8.5 |
| High Stakes | Level 20, 2 stars | 0% | 25% | 69% | 8.5 | 79% | 8.0 |
| High Stakes | Level 35, 3 stars | 0% | 25% | 68% | 8.2 | 80% | 8.0 |
| High Stakes | Level 60, 5 stars | 0% | 18% | 62% | 8.1 | 72% | 7.9 |

The strongest three win only 3 to 12% more than any three. A plan is worth more. `npm run sim -- synergy 2400` sends teams built around one idea against equal teams without one:

| Idea | Wins | Reactions a fight |
|---|---|---|
| Wildfire | 51 to 57% | 1.2 to 1.8 |
| Shatter | 56% | 2.4 |
| Conduct | 60 to 62% | 1.2 to 1.3 |
| Flashpoint | 54% | 1.4 to 1.5 |
| Rude Awakening | 53 to 54% | 0.8 to 1.0 |
| Poison garden | 63% | none |
| Shield and glass: one draws the foes, one hits hard | 60% | 1.1 |
| Kiln Heat, Long Dusk | 61%, 60% | 1.2, 1.4 |
| Thunderhead, Spring Tide | 61%, 52% | 0.5, 0.3 |
| One held breath: echoes and weather that stays | 56% | 0.4 |
| First and last, a wall, pack hunters | 52%, 51%, 50% | 0.5, 0.6, none |
| A marching band | 49% | 0.9 |
| Two on a string: Cupidkodok and somebody worth healing | 48% | 0.5 |
| Fire put out twice | 45% | 0.5 |
| Nothing gets through: glass, threads and somebody who will not fall | 42% | 1.2 |

The last four are pretty ideas that a bot cannot turn into wins. Glass and threads catch parts of the same hit, so the second one adds less than a second attacker would.

Islands, `npm run sim -- islands 400`, a team one level under the fight, grown as far as bots are by then:

| Island | Wild fights, sensible | Rival and elite, sensible | Warden, sensible | Warden, biggest number | Warden, attack only |
|---|---|---|---|---|---|
| Drybell Cay | 100%, 3 to 6 rounds | 81 to 93%, 5 to 7 | 77%, 9 rounds | 45% | 2% |
| Lanternmire | 97 to 98%, 5 | 90 to 94%, 7 | 59%, 9 | 16% | 0% |
| Kiln Atoll | 91 to 98%, 5 to 6 | 83 to 85%, 6 to 7 | 60%, 8 | 14% | 1% |
| The Vane Stacks | 89 to 97%, 5 to 7 | 76 to 85%, 6 to 8 | 64%, 8 | 21% | 0% |
| The Standing Sea | 80 to 99%, 5 to 7 | 86%, 7 | 76%, 9 | 8% | 0% |

First fights at level 1, `npm run sim -- newcomers`, sensible play: a starter alone wins 95 to 100% of the very first fight and 92 to 100% of the second, in 4 to 12 rounds. With two friends the second fight is harder, 88 to 91%, because the foes come in threes too.

Duels, `npm run sim -- duels 2000`, one of each role, two equal bots that play well and hide their plans:

| Teams | First side wins | Rounds | Decided by the round limit |
|---|---|---|---|
| The same team twice | 51% | 10.4 | 20% |
| Any teams | 48% | 9.1 | 10% |
| Tier 6 and up against tier 1 to 3 | 49% | 9.5 | 12% |

Over 1200 duels each, all 90 forms win 45 to 57% against other families (`npm run sim -- forms 1200`). Lowest are Cumulamb, Krakenopy and Lampinch, highest Requimoth and Thunderjack. Two forms of one family can still counter each other: Sporrow beats Toadstork in 85% of duels and Stormanta beats Kitelet in 80%, mostly because of their elements. **Measure this again after every change to a kit.** The first version of the 57 ultimates had moved the forms apart, 38 to 59%, and nothing else showed it.

Every ability is worth using (`npm run sim -- abilities 1000`): a team that may not use one of them wins less than half against its twin, or about half where the difference is smaller than 1000 duels can show (up to 52%).

"Sensible" is a bot that sees everything and rarely errs. People will win less.

**Open points**
- The first fight of Drybell is short and easy, on purpose, for new players.
- Several fights in a row without a camp are much harder than the table, which starts each fight at full HP. The map warns when the team is worn out.
- A driftkin alone in the arena meets one foe, and wins 77 to 88% with good play.
- Teams built around a wall or a certain weather set off few reactions. They win in other ways, but show the system less.
- Some gifts make no difference that bots can show: Halcyora, Tumbleslate, Thunderjack, Cupidkodok, Vixtinguish and Nyumbra win 50 to 52% without theirs. People may find more in them.
- About one duel in ten ends by the round limit, one in five between two equal teams.
- Duel numbers come from bots. The strength of single species between people is not measured yet, and prizes are a first guess.
- Someone with many accounts can still collect five prizes a day by beating each of them once.

## Not built yet

A seasonal track, a duel leaderboard.

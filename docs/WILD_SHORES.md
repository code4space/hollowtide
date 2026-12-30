# Wild Shores

The design of the update that reworks searching, evolution, teams, training and ability ranks.
Numbers here are the starting point. Simulations may move them, and then this file moves with them.

## What was wrong

- `WILD_SPECIES` held every stage of a line, and a search picked from all of them. A second or third form came as easily as a first one, so evolving was the slow way to something the reeds hand out.
- One shore, one pool, one picture. After sixty kinds a search holds nothing new.
- A duplicate gave a star, then a few shards.
- "Suggest a team" knew one answer.
- A rank was "8% stronger" and a star was "4% stronger". Nobody can feel that.
- A benched Familiar could only catch up by being carried through fights.

## Promises that stay

- The server decides. The browser sends what the player wants, never a result.
- Affinity never raises stats, never goes down and cannot be ground out.
- Nothing costs money. Every chance is published in the game.
- Nothing a player owns is taken away or made weaker by this update. Evolved Familiars that were found by searching stay what they are.
- Duels stay even: no stars, no mastery, no perks, ranks as before.

## 1. Three hollows

The sea's sound went into hollow places when the tide stopped. Driftkin gather around them. All three are built around a spiral.

| | The Reed Hollow (`glade`) | The Sunken Stair (`stair`) | The Broken Orrery (`orrery`) |
|---|---|---|---|
| Where | The home shore | Lanternmire, under the marsh | A cliff of the Vane, above the clouds |
| Opens | With the guide, as today | Lanternmire is finished | Kiln is finished |
| Look | Twilight, reeds, a hollow tree with a spiral | A flooded spiral stair of dark stone, black clear water lit from below, drowned lamps, slow rings on the surface | A cracked dome, brass rings turning on their own, a galaxy spiral in the floor, storm light, stars that fall in |
| At home | bloom, stone, ember, venom, and the young of everybody | tide, frost, gloom | gale, spark, lumen |
| Its own habit | **Patience.** Everybody stays for one more attempt | **Two shadows.** Two guests rise, always of the same tier. You call one | **The lens.** Point it at gale, spark or lumen, and guests of that element come 2.5 times as often within their tier |
| Rings | As they are | Slower, one more long ring from tier 3 | Faster and closer together, a little wider |
| Rare (tier 6 and up) | 4% | 7% | 8% |

None of the habits changes how often a tier comes. They decide who it is, or how long it stays.

Whoever has a tier of the Stair to itself (Aspicle, Hollowulf, Egretful, Borealynx) rises alone, and so does somebody grown. Two shadows are nobody the player has met: only the one that is called counts, and nothing else can be done before that.

- The promise after 30 searches counts across all three. Bait, trails, the tide of the day and the kinds needed (6, 14, 24) work everywhere.
- A trail is followed only at a hollow where that kind lives. The notice beside the hollow says where it leads. A trail that a later form left before this update leads to the young of its family.
- Once a day each hollow has something to find: `look around` gives a treat and 8 to 15 dust, a note one time in five, rarely a charm, and a line of text.
- **The passage.** Each week one family per hollow is passing through: it comes three times as often within its tier. Never tier 8, and never somebody without a neighbour in its tier, who could not come more often anyway.
- Kinds that have not been befriended come 1.5 times as often within their tier, so a full crew does not hide a new face.

### Pools

Only young forms and kinds without a line are ever drawn in the ordinary way.

| Tier | Reed Hollow | Sunken Stair | Broken Orrery |
|---|---|---|---|
| 1 | Dewmote, Sporrow, Quarrat, Yaklet, Threadle, Prismite, Waddlet | Dewmote, Yaklet, Waddlet | Prismite |
| 2 | Brinepup, Cinderkid, Thimbloom, Kitelet, Cairnlet, Hopfuse, Fizzard, Erminkle, Nudibrat, Mopewing, Lampinch, Jouley | Brinepup, Erminkle, Mopewing | Kitelet, Hopfuse, Fizzard, Lampinch, Jouley |
| 3 | Kettlewren, Snuffox, Trumpetal, Tonicat | Floeling, Lurelet, Chinchillow, Nyaminyut | Cumulamb, Parasquall, Filabee |
| 4 | Crumbino, Chimlet | Aspicle | Stingalong, Monocalf |
| 5 | Kilnadillo, Tumbleslate, Bogre | Hollowulf | Bellowhale, Halcyora |
| 6 | Glasshush, Capybarrow | Egretful | Dragonflute |
| 7 | Amethowl | Strandelope, Hibernaut | Coilossus |
| 8 | Mangrave | Borealynx | Astrolabrador |

Weights by tier 1 to 8: Reed Hollow 26, 32, 20, 12, 6, 3, 0.8, 0.2. Sunken Stair 16, 26, 26, 16, 9, 4.6, 2, 0.4. Broken Orrery 10, 26, 24, 20, 12, 5, 2.3, 0.7.

### Somebody grown

Every ordinary search has a small chance to bring a later form of a line that lives there: 0.8% at the Reed Hollow, 1% at the Stair, 1.2% at the Orrery. One in five of those is a last form. The kinds needed for tier 6 and up still count.

- It comes at the level its evolution asks for (30 at most, 2 stars), knows its business and wears the mark **Came grown**.
- Branches (Buccanotter, Lullamoth and the others) and Nyumbra never come. They are only ever raised.
- If its kind is in the crew already, it counts as a duplicate, and the one at home learns up to its level if it was behind.
- It has a show of its own. This is the rarest thing that can happen at a hollow.

Raising is the other way, and it keeps its own worth: the friend you raised carries its bond, its ranks, its stars and its memories along, wears the mark **Raised by you**, earns 3 echoes for its family, and only raised lines count towards the raising goals. Luck gives you somebody ready. Raising gives you somebody who knows you.

### What it comes to

From `npm run sim:catching` and four bots that played 130 fights and more each:

- A career still has about 410 searches (416 for the bots), and bait comes at 1.8 for each.
- 24 kinds take about 32 to 40 searches, 33 in the old game. Then it depends on raising: whoever raises somebody every ten searches has 60 kinds after 140 and 90 after 390. Whoever never raises anybody has about 53 after 410, where the old game gave 67 of its 76 for searching alone.
- Somebody grown comes four or five times in that career, a last form about once.
- A named tier 8 joins after about 270 searches at the Stair or the Reed Hollow, and 150 at the Orrery.
- Good hands win a tier 8 duplicate with plain reeds at the first try in 18% of cases, 21% with a friend of the family and 28% with a Soulbound one.

### Kin

- **A friend vouches.** If somebody of its family is in your crew, the chance is 15% better, and 5% more for each affinity rank of the closest one (40% at Soulbound). The rings glow 4% wider for each of those ranks.
- **Echoes.** A duplicate leaves 2 echoes for its family, besides the star or the shards of today. Echoes are also earned by raising (3), by passing a trial (2), by each new affinity rank of a family member (1), and at the mill (1).
- Echoes pay for ability ranks 4 and 5 and for the great evolutions.
- **Mastery** counts all echoes a family ever earned. Spending never lowers it.

| Rank | Earned | Gives the whole family |
|---|---|---|
| 1 Familiar Face | 2 | Rings of this family glow 10% wider |
| 2 Old Tricks | 5 | Ability ranks cost a fifth less dust |
| 3 Second Nature | 9 | Its role passive is a fifth stronger |
| 4 Quick Study | 14 | Learns 25% faster everywhere |
| 5 House Crest | 20 | A crest on its card, and 10 Momentum at the start of a fight (once per team) |

### Rings, and the colours that explain them

Three zones, the same in the lesson and at every hollow, told apart by colour, shape and word:

- **Gold, "Perfect"**: the ring lies on the line. Counts fully.
- **Green, "Good"**: close enough. Counts half.
- **Purple, "Not yet" and "Too late"**: hands off. A touch here is a miss.

False rings are purple all the way, with thorns. The lesson "Gently Does It" is played: slow ring, the player must land a Perfect, then a Good on purpose, then let a purple moment and a false ring pass without touching, then one whole approach at full speed. A wrong touch is answered at once with what happened (early, late, by how much) and the ring comes again.

## 2. Evolution

Stages one and two stay as they are: small, personal conditions, early in the game.

Tier 6 and up is a long friendship. Each path keeps the conditions that were written for it, and adds:

| | Into tier 6 | Into tier 7 (Breadnought, Telescopard, Nyumbra) |
|---|---|---|
| Level | 36 | 42 |
| Bond | Friendly | Close |
| Deep Amber | 1 | 3 |
| Echoes of its family | 3 | 6 |
| Trial | yes | yes, with a vow of its own |

Dust 100 to 150 is gone from those paths; keepsakes stay.

**Deep Amber** (`amber`): sea-glow gone hard, and something in it still moves. From the first win over each Warden and each Sleeper depth, the restless Sleeper of the week, the bosses of the Spire the first time, and one weekly goal. Wardens and Sleepers beaten before this update pay theirs once, through the Journal.

### The Reflection (trials)

Before a great change, a Familiar meets what it could become. The foe is its own later form, seen in still water, grown strong. The Familiar has to be there; two friends may come along.

Winning is not enough. Each trial has a **vow**, and it is about how you win:

| Who it becomes | Vow |
|---|---|
| Tanker | *Nobody falls.* All three stand at the end |
| Combat | *Its own hands.* It lands the last blow itself |
| Support | *Everybody whole.* The team ends above half of its HP |
| Nyumbra | *Swallow the dark.* It swallows 4 effects and lets them out before it wins |
| Breadnought | *Let it rise.* The fight reaches round 6, and nobody falls |
| Telescopard | *Eyes on it.* Three foes fall while Marked |

A trial can be tried as often as one likes, costs nothing, and is always fought by hand. A broken vow says when it broke and what would have kept it.

The ceremony gets a longer beginning for tier 6 and up: the reflection steps out of the water.

## 3. New Familiars

Thirteen families, 21 species. Every one: a body nobody else has, its own voice, walk, habits, home, two secrets, an accessory, a skin, an ultimate with its own scene.

| Id | Name | Tier | Elements | Role | Where |
|---|---|---|---|---|---|
| 2221, 2222 | Crumbino, **Breadnought** | 4, 7 | ember, bloom | Tanker | Reed Hollow only |
| 2821, 2822 | Chimlet, Fumigator | 4, 6 | venom, ember | Combat | Reed Hollow only |
| 2321 | Capybarrow | 6 | bloom, stone | Support | Reed Hollow only |
| 2721, 2722 | Aspicle, Cobrrra | 4, 6 | frost, venom | Combat | Sunken Stair only |
| 2921 | Egretful | 6 | gloom, tide | Support | Sunken Stair only |
| 2121 | Hibernaut | 7 | tide, frost | Tanker | Sunken Stair only |
| 2725, 2726 | Chinchillow, Eiderdowager | 3, 5 | frost, gloom | Support | Sunken Stair only |
| 2621, 2622 | Stingalong, Scorpylon | 4, 6 | spark, venom | Tanker | Broken Orrery only |
| 3021, 3022 | Monocalf, Telescopard | 4, 7 | lumen, gale | Combat | Broken Orrery only |
| 2421 | Dragonflute | 6 | gale, bloom | Combat | Broken Orrery only |
| 3025 | Astrolabrador | 8 | lumen, spark | Support | Broken Orrery only |
| 2123, 2124 | Waddlet, Mallardroit | 1, 3 | tide, then tide and gale | Combat | Reed Hollow, Stair |
| 2631, 2632 | Jouley, Wombattery | 2, 4 | spark, then spark and stone | Support | Reed Hollow, Orrery |

### Who they are

**Crumbino and Breadnought.** A dreadnought is a ship in armour from end to end, and this one wears crust. (It was called Rotinoo until the harbour office opened. Its number, 2222, is the same.) *Crumbino* is a calf of pale dough that has not decided on a shape: a stub of a horn like a pinched bun tip, flour on its knees, a linen cloth on its back that it refuses to take off. *Breadnought* is a rhinoceros of overlapping crust plates, scored like a good loaf; the cuts glow like an oven door left ajar. Its horn is a twisted, dark baked braid, its tail an ear of wheat, its feet dusted white, and steam comes out of the scores when it breathes. Not a loaf with a face: a big, warm, armoured animal that happens to be bread. Nature: affectionate. It cannot stand anybody going hungry, breaks a piece off its own armour for whoever looks tired, and sulks if nobody eats it. Walks like a slow drum, sniffs at ovens, sleeps in a circle and *rises* a little while it sleeps.
Fight: **it rises.** Every hit it takes makes it rise (a stack, up to 5): bigger, warmer, a thicker crust. Its signature *Break Bread* spends the rise: every teammate gets a piece (heal and barrier for each stack). Ultimate *Out of the Oven*. The more it is beaten, the more there is for everyone.

**Chimlet and Fumigator.** *Chimlet*: a hatchling that lives in a chimney pot and wears it like a shell, two eyes and a puff of coloured smoke. *Fumigator*: a long, low alligator with a row of brick chimneys down its back, each with smoke of another colour; soot freckles, ember teeth, a tail like a poker. Nature: mischievous. Polite, sooty, always leaning on something. Fight: **smoke that lights.** Lays a smoke of poison over all foes; any fire turns poison into burning at once. A setter that also sets itself off, slower than two specialists.

**Capybarrow.** A very large, very calm capybara with a small grassy burial mound on its back: a ring of tiny standing stones, clover, a sleeping bird, sometimes a visitor. Everybody sits on it. Nature: sleepy. Nothing has ever upset it. Fight: **nothing to be upset about.** Takes burdens off friends into its mound and grows clover from them (heals per burden buried).

**Aspicle and Cobrrra.** *Aspicle*: a thin little snake, blue nosed, wrapped in a knitted scarf far too long, an icicle for a rattle. *Cobrrra*: a cobra whose hood is a fur-lined parka hood, icicles along the rim, breath in clouds, a coil like a frozen rope. Nature: shy. Always cold, denies it, says "brrr" in the middle of words. Fight: **slow poison.** Venom works harder in cold blood: poison on a chilled foe ticks twice, and slowed foes are hit harder.

**Egretful.** A tall, thin, grey egret that stands in shallow water and looks at its reflection; the reflection moves a moment later and does it better. A wing it hides its beak behind, one leg always up, ink at the feather tips. Nature: curious, about how it might have gone. Fight: **what might have been.** Takes the last bad thing back: restores the HP lost since the last turn, puts a cooldown back, and can undo a fall once per fight.

**Hibernaut.** A bear in an old brass diving suit, asleep at the foot of the stair. A round helmet with a fogged window and one bear eye, a hose that goes nowhere, moss on the boots, bubbles that are snores. Nature: sleepy, then protective. Fight: **sleeps through it.** Lies down and sleeps on purpose for a turn: takes far less and heals, and wakes with a blow that carries what it slept through. Being put to sleep by a foe only helps it.

**Chinchillow and Eiderdowager.** *Chinchillow*: a chinchilla round as a cushion with buttons down its middle, cold to the touch, falls asleep in the middle of being cute. *Eiderdowager*: the same animal grown into a grand old lady in a quilted gown of eider down, a nightcap like a crown, a candle she never lights. Nature: affectionate, strict about bedtime. Fight: **bedtime.** Tucks a friend in (a barrier that heals when it runs out) and puts a chilled foe to sleep.

**Stingalong and Scorpylon.** *Stingalong*: a small scorpion that hums, with a tail like a tuning fork and claws like castanets. *Scorpylon*: a scorpion built like a line of telegraph masts: lattice legs, glass insulators along a tall tail that ends in a humming lamp, wires that sag between the joints. Nature: playful, sings the wrong words. Fight: **the line.** Draws lightning: foes must hit it, and every blow runs down the wire into a shocked or poisoned foe.

**Monocalf and Telescopard.** *Monocalf*: a giraffe calf with a folded brass neck and one very big lens it looks through with great care. *Telescopard*: a camelopard with a neck that slides out like a telescope, ring by ring; spots like star charts, small hooves, a lens for a face that turns to focus. Nature: curious. Fight: **long sight.** Marks from far away, and what it looked at for a whole round it hits without fail. The slowest first turn and the longest shot of the crew.

**Dragonflute.** A dragonfly whose long body is a reed flute with finger holes of light, four wings of grass-green glass that play a chord as it hovers. Nature: playful. Fight: **a tune.** Quick notes: each hit in a row is a little higher and a little harder, and the tune carries on into its next turn if nobody interrupts it.

**Astrolabrador.** A large, happy dog the colour of night, with a brass astrolabe turning around its neck and shoulders, stars caught in its coat and a comet for a tail. It fetches: falling stars, mostly. Nature: affectionate and playful. It is one of the most powerful beings of the islands, and would like you to throw something. Fight: **fetch.** Throws a star for a friend: that friend acts next and its next hit is a certain critical; the star comes back and lands somewhere else. The oldest reader of the sky: shows the team what comes a round earlier.

**Waddlet and Mallardroit.** *Waddlet*: a duckling with boots that are not a pair. *Mallardroit*: a drake with excellent posture and no luck at all, a sash, one feather always wrong. Nature: mischievous by accident. Fight: **clumsy.** Trips over its own hit: a random small extra (trips the foe, spills water on it, lands on somebody else). Never the same twice.

**Jouley and Wombattery.** *Jouley*: a wombat joey with two brass poles for ears and a full pouch of static. *Wombattery*: a square, solid wombat with a glass battery on its back that fills as it digs in; everything about it is a cube, and it is proud of that. Nature: protective. Fight: **stored for later.** Keeps Momentum the team would waste, and gives it back when somebody needs an ultimate.

### Nyumbra

Nyumbra moves from tier 5 to tier 7 and gets abilities of its own.

- It can only be raised from Nyaminyut. It never comes on its own.
- Look: no longer a big Nyaminyut. A cloak of night with a drawstring throat; inside it, very far away, the lamps it swallowed, moving like stars. Two small hands hold the string. It bows its opening to look at you.
- Fight: it **keeps** what it swallows. Up to five effects stay inside as stars, and each star darkens the field: foes hit 4% less hard per star. It can give a swallowed boon to a friend. *Last Lamp* lets everything out at once. Ultimate *Closing Time*: for one round no foe can gain anything.
- Needs: level 42, Close, bitter food 6 times, 5 lamps swallowed for real (win 3 fights in Long Dusk), 3 amber, 6 echoes, its trial.
- Everybody who has one keeps it, with the new strength.

Nyamelody stays where it is: earlier, kinder, another role.

## 4. The Tide Mill

On the harbour wall stands a mill that ran on the tide. The tide stopped. Familiars turn the wheel now, and it turns out to be good for them. Moth oils it, and Perrin complains about the noise.

Opens when the guide is finished.

| Program | Takes | Gives | From mill level |
|---|---|---|---|
| The Wheel | 1, 4 or 8 hours | Experience | 1 |
| Harbour Errands | 4 hours | Treats, dust, sometimes a page to read. An element is wanted each day and gives half more | 2 |
| The Old Songs | 8 hours | 1 echo of its family, a little experience | 3 |

| Mill level | Places | Also | Costs |
|---|---|---|---|
| 1 | 1 | The Wheel | open |
| 2 | 2 | Errands | 200 dust |
| 3 | 2 | The Old Songs | 450 dust, 1 Unburnt Wick |
| 4 | 3 | The Wheel gives a fifth more | 900 dust, 1 Kiln Glass |
| 5 | 4 | Everything takes a fifth less time | 1600 dust, 2 Deep Amber |

- Whoever works at the mill is away: no fights, no expedition, no Spire. Duels are the exception, because they only borrow its kind and give it nothing. It can be called home at any time and keeps the experience of the time it was there.
- **Nobody learns more at the mill than you could show them.** Experience stops at the level of the strongest Familiar outside the mill. The mill lets the bench catch up; the front is won in fights.
- Two at the wheel who share an element learn 10% faster.

**Things to read** (`notes` 150, `log` 700, `memoir` 3000 experience): Drift Notes, a Ship's Log, a Captain's Memoir. From errands, spots of the hollows, goals, Wardens, the Spire and the Undertow. The same rule: reading never lifts anybody above your strongest.

## 5. Abilities and stars

What a card says is what happens: the engine uses the numbers of the rank, and the card shows those same numbers.

| Rank | Costs | Brings |
|---|---|---|
| 2 | 40 dust | Stronger numbers |
| 3 | 120 dust | Stronger numbers, and **a new touch**: something small and useful by kind of ability (Momentum, a longer effect, one turn less to wait) |
| 4 | 240 dust, 2 echoes | Stronger numbers |
| 5 | 400 dust, 4 echoes | Stronger numbers, and **its mastery**: an effect written for that ability |

- Before every upgrade: each number now and after, and what opens. New effects are marked.
- Strength grows by 8% a rank as before; the touches are worth about as much again, and are what one feels.
- Ranks that were paid for keep their new touches at once.

| Star | Level up to | Also |
|---|---|---|
| 2 | 60 | 4% stronger |
| 3 | 90 | 4%, **Steady**: its role passive is a tenth stronger |
| 4 | 120 | 4%, **Practised**: its ultimate is 6% stronger |
| 5 | 150 | 4%, **Radiant**: the first wait for its signature is one round shorter, and it shines |

Signatures are ready from the first turn, so Radiant counts for the wait after their first use. Stars, touches and masteries act only outside duels.

What rank 3 opens. The first line that fits is taken:

| Ability | Touch |
|---|---|
| Waits 4 rounds or more | *Short Breath*: ready one round sooner |
| Strikes and leaves something lasting on a foe | *It Sticks*: that lasts one turn longer |
| Strikes several, or many times | *A Good Eye*: a critical hit is 12% more likely |
| Any other blow | *Follow Through*: 5 Momentum |
| Heals | *A Little Extra*: a thin barrier on whoever it heals |
| Covers a teammate | *Soft Inside*: restores a little HP as well |
| Gives a teammate something lasting | *It Lasts*: one turn longer |
| Guards itself | *Sure Footing*: mends 1 Guard |
| Anything else | *Second Wind*: 5 Momentum |

## 6. Teams

Eight ways to win, each built from what the player owns, for the foes at hand:

| Strategy | Idea |
|---|---|
| Even Keel (balanced) | One of each role, few holes |
| First Light (burst) | Win before round three |
| Long Haul (sustain) | Never fall, never hurry |
| Chain Work (combo) | One leaves it, another sets it off |
| Own Weather (weather) | Bring the sky you like |
| Not Your Turn (control) | They never get to play |
| Full Bar (ultimate) | Everything for the next ultimate |
| Sleeper Watch (boss) | One big thing, read well |

Each says what it is for, how to play it in three steps, what every member does there and why it was chosen, which abilities, traits, weather and commands hold it together, what it does well, what it fears and who beats it, how it does against these foes, and who would make it better: a friend who is ready now, or one who only needs to grow. Two can be laid side by side. Six can be kept under a name.

**A dry run**: any team can be sent through a dozen quick rehearsals against the foes at hand. The result is honest: how many were won, how long they took, who fell. It is the same engine with a sensible player at the helm.

No strategy is the best. The simulator (`npm run sim -- strategies`) has to show at least five of the eight winning somewhere no other wins better, and none winning everywhere.

## 7. The first mate

**In fights** (`mate`): opens after 30 won fights, once the guide is done. The first mate makes one decision at a time, reads what everybody can read, and says why. Four orders: *Keep steady*, *Press on*, *Hold the line* and, after three Wardens, *Mind the beast*. Touching any card takes the helm back.

> The first mate only fights what you have beaten.

So by hand: a Warden or Sleeper depth for the first time, Spire floors above your best, High Stakes, trials, duels, and drills.

**At the hollows** (`calling`): opens with 24 kinds. Choose a hollow, whom you hope for, the bait, how many searches and how much to spend. The first mate's hands are *Good* on every ring and never *Perfect*, which the odds book says as well. It stops for everybody new, for anybody grown, for the tier or the kind you named, and when a limit is reached. Whoever it stops for is still there, waiting for you.

## 8. Unlock order

guide (15 steps) → the mill, duels, tides → 30 wins: first mate → Lanternmire: the Sunken Stair → 24 kinds: calling → Kiln: the Broken Orrery → trials with the first tier 4 friend at level 31.

## 9. Test accounts

`npm run seed -- accounts` makes them in the throwaway database of `npm run dev`, never in a player's save. See `docs/TEST_ACCOUNTS.md`.

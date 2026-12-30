# Test accounts

Five accounts, each at the point in the game it is meant to test. They live only in a throwaway database that sits inside this working copy. Nothing here reads or writes a real save.

**Password for all five:** `long-enough-1`

| Username | Made for | What is in it |
|---|---|---|
| `fresh` | The start of the game | Nothing at all. The whole guided start, from the first step on the shore to the first search |
| `god` | Everything late in the game | Every Familiar at its peak (level 150, five stars, all abilities at rank 5, Soulbound), every island and hollow open, every Sleeper beaten three depths deep, floor 100 of the Spire, 9,999 of everything |
| `evolve` | Evolution | One Familiar ready for each path, and six that still have to pass their trial, one for every kind of vow. Three strong guards to take along |
| `summon` | Summoning | Hundreds of searches in all three hollows. Three guests are already waiting: one found grown up, one you already own, one stranger. Every rank of family mastery is present once |
| `teams` | Team building, stances and the first mate | 32 Familiars of level 44 to 56 that fit all eight strategies, with different ranks and stars |

## What to try with each

### `fresh`
1. Follow Perrin through the start. Nothing is locked that the guide has not explained.
2. When the first search opens, play the lesson about the rings: it wants a Perfect, a Good, and a purple stretch that you let pass.

### `god`
1. **Collection:** open any page. Look at the skins, accessories and the family sheet.
2. **Adventure and Sleepers:** use the four stances of the first mate against a Sleeper, and take the wheel back in the middle of a fight.
3. **Spire:** climb with teams that never fit an ordinary save.

### `evolve`
1. **Collection, any ready Familiar, Evolution:** watch the change. Breadnought, Telescopard and Nyumbra have a rite of their own.
2. Six Familiars show "Face to face". Their trial has a vow: keep it and the path opens, break it and nothing is lost.
3. Start a trial, reload the page in the middle, and go on.

### `summon`
1. **The Reed Hollow:** answer the three waiting guests. The one you already own comes more easily, and the page says by how much.
2. **The Sunken Stair:** two shadows rise together. Call one of them by its shape.
3. **The Broken Orrery:** point the lens at gale, spark or lumen, then search.
4. **The first mate searches for you:** choose what it stops for and how much it may spend. It never does better than a Good touch.

### `teams`
1. Choose any fight, then **Ideas**: eight strategies built from this crew, each with its plan, its weak side and who would make it better.
2. Compare two of them, keep one, and use **Try it out** to see how a dozen fights would go.
3. Let the first mate steer and change the stance during the fight.

## Start it

Two terminals, both in the root of the repository.

```powershell
$env:PORT='3136'; $env:LOCAL_DB_PORT='54456'; npm run dev -w apps/api
```

```powershell
$env:API_URL='http://localhost:3136'; npm run dev -w apps/web -- --port 5336
```

Make the accounts once (a name that exists is left as it is):

```powershell
$env:LOCAL_DB_PORT='54456'; npm run seed -w apps/api -- accounts
```

Only one of them, for example after you have used it up in a new database:

```powershell
$env:LOCAL_DB_PORT='54456'; npm run seed -w apps/api -- accounts long-enough-1 evolve
```

For the office, invite yourself and open `/admin/setup` with the code it shows. What the office can do is in [ADMIN.md](ADMIN.md).

```powershell
$env:LOCAL_DB_PORT='54456'; npm run admin -- add YourName
```

The accounts are defined in `apps/api/scripts/seed/accounts.ts`. A test builds each one and checks that it holds what this page promises.

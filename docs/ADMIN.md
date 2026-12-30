# The harbour office

The place to look after players, at `/admin`. It is a part of the game's own site, but administrators are not players: they have accounts, sessions and a sign-in of their own.

## The first administrator

Only somebody with access to the server can make one. No page and no request in the game can.

`my-server` stands for the server's name in your SSH settings.

```powershell
ssh my-server sudo hollowtide admin add YourName
```

It shows a setup code, once. Open `/admin/setup` within 48 hours, type the code and choose a password of at least 12 characters. On your own computer the command is `npm run admin -- add YourName`.

Lost the password? This ends the old one at once and shows a new code:

```powershell
ssh my-server sudo hollowtide admin code YourName
```

## Roles

More people are invited under **Staff**, each with a setup code of their own.

| | Support | Manager | Owner |
|---|---|---|---|
| Look at players, records and the overview | yes | yes | yes |
| Hand out a reset code for a lost password | yes | yes | yes |
| Change currencies, items, experience, Familiars, unlock islands and features | | yes | yes |
| Suspend, ban, reactivate, sign out | | yes | yes |
| Reset a player's progress, bring a copy back | | | yes |
| Invite, change and dismiss administrators, read who they are | | | yes |

The server checks the role on every single request. Nobody can change their own role, and one owner always remains.

Whoever may hand out reset codes can get into any player's account with one. Choose support staff with that in mind. Every code is in the records.

## What it can do

- **Players:** search by name or player ID, filter by status, sort by any column.
- **The file of a player:** team, saved line-ups, numbers and progress; every Familiar; the purse with all that came and went; islands and features; account, sessions and status.
- **Familiars:** give any species at any level, star and rank, as a duplicate that raises mastery or as a separate one. Change one, take one away, and give back what was taken.
- **Purse:** add or take currencies, charms, materials, food, gifts and books. Never below zero.
- **Progress:** set level and experience, open or finish islands, open features.
- **Account:** suspend (with or without an end), ban, reactivate, sign out everywhere, hand out a reset code.
- **Reset:** the player starts at the beach again. A copy of everything is kept first and can be brought back.

Hollowtide has no equipment with stats. What a Familiar wears is unlocked by its bond, so giving it affinity opens its outfit.

A change is saved in the real database in one step, together with its line in the records. A player who is online sees it at once, with a note about what came. Somebody in the middle of a fight, an expedition or a duel keeps what is running: the office says so and asks you to wait where a change would break it.

## Records

Every change has a line: who, whom, what, the value before and after, when, why, and from which address. They can be searched by player, administrator, action and day. The database itself refuses to change or delete a line.

## Players who lost their password

Hollowtide knows no email address, so there are two ways back, and they work together:

1. **Six recovery codes**, shown when the account is made. Each opens the account once and lets the player choose a new password. New ones can be made in Settings, with the password.
2. **A reset code from the office**, for somebody who lost those too. In the file of the player: **Account, Give a reset code**. It works once, for 24 hours. The player opens the sign-in page, **I lost my password**, and types it.

Before handing one out, make sure it is the right person: ask what a stranger could not know, such as their first Familiar or their last fights, and compare it with the file.

You never see or choose a player's password. Using a code signs out every device. After a code from the office, all older recovery codes end as well and the player gets six new ones, in case somebody else had taken them.

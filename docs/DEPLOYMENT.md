# Running Hollowtide on a server

The game lives at **https://htide.inibray.site**, on one Ubuntu server. The office for administrators is at `/admin` (see [ADMIN.md](ADMIN.md)).

```
browser ── HTTPS ──> Caddy (ports 80 and 443)
                       ├── pages, pictures, sounds   /opt/hollowtide/releases/current/web
                       └── /api ──> game server (127.0.0.1:3101, one Node process)
                                      └── PostgreSQL 16 (a socket on this machine, no password, not on the network)
```

This repository is public, so the guide names neither the address nor the login of the server. `my-server` stands for its name in your SSH settings, `<address>` for its public address.

Everything has a place of its own, so other programs can move in beside it.

| What | Where |
|---|---|
| Releases, the newest five | `/opt/hollowtide/releases`, `current` points to the one that plays |
| Node, for this game only | `/opt/hollowtide/node` |
| Secrets, readable by root only | `/etc/hollowtide/api.env` |
| Backups | `/var/backups/hollowtide` |
| Web server | `/etc/caddy/sites/hollowtide.caddy` |
| Services | `hollowtide-api.service`, `hollowtide-backup.service`, `hollowtide-backup.timer` |
| Users without a login | `hollowtide` runs the game and owns its database, `hollowtide-deploy` puts releases in place |

## Every day

All of it with one command on the server. `sudo hollowtide help` lists everything.

```powershell
ssh my-server sudo hollowtide status
```

```powershell
ssh my-server sudo hollowtide logs
```

The game starts again by itself after a crash and after a reboot.

## Put a new version online

### From GitHub

Every push to `main` runs all checks, builds a release and sends it to the server (`.github/workflows/deploy.yml`). Before the switch the database is backed up. If the new version does not answer within 30 seconds, the version before it plays on and the workflow fails.

By hand: **Actions, Deploy, Run workflow**.

### From your own computer

```powershell
npm run release
```

```powershell
npm run release:send -- my-server
```

## Go back

```powershell
ssh my-server sudo hollowtide rollback
```

Or **Actions, Deploy, Run workflow, rollback**. It takes a few seconds and touches no data.

A release never undoes a change to the database. That stays safe as long as migrations only add: a column or table is removed one release after the code stopped using it.

## Backups

Every night at 19:15 UTC (02:15 in Jakarta), and before every release. They are kept for 30 days, and the newest ten in any case.

```powershell
ssh my-server sudo hollowtide backup
```

```powershell
ssh my-server sudo hollowtide backups
```

Put one in place. It asks first, and the database of that moment stays under another name:

```powershell
ssh -t my-server sudo hollowtide restore hollowtide-20261231-191500.dump
```

The backups lie on the same disk as the game. Fetch one now and then, so that losing the server does not lose the players:

```powershell
cmd /c "ssh my-server sudo cat /var/backups/hollowtide/hollowtide-20261231-191500.dump > hollowtide.dump"
```

## Secrets for GitHub

**Settings, Secrets and variables, Actions, New repository secret.** Four of them, all about reaching the server:

| Name | Value |
|---|---|
| `VPS_HOST` | The public address of the server |
| `VPS_USER` | `hollowtide-deploy` |
| `VPS_SSH_KEY` | The private half of a key made only for this |
| `VPS_KNOWN_HOSTS` | The line that proves the server is the right one |

`DATABASE_URL` and `JWT_SECRET` are **not** among them. They never leave the server, and the build does not need them.

Make a key for deploying. Leave your own key out of GitHub:

```powershell
ssh-keygen -t ed25519 -f $HOME\.ssh\hollowtide_deploy -C hollowtide-deploy -N '""'
```

Let the server accept it. The key can then send a release, go back to one, and list them. It opens no shell:

```powershell
Get-Content $HOME\.ssh\hollowtide_deploy.pub | ssh my-server sudo hollowtide allow-key
```

Try it. This lists the releases:

```powershell
ssh -i $HOME\.ssh\hollowtide_deploy -o IdentitiesOnly=yes hollowtide-deploy@<address> releases
```

Hand the four values to GitHub, from inside the repository:

```powershell
gh secret set VPS_HOST --body <address>
```

```powershell
gh secret set VPS_USER --body hollowtide-deploy
```

```powershell
cmd /c "gh secret set VPS_SSH_KEY < %USERPROFILE%\.ssh\hollowtide_deploy"
```

```powershell
ssh-keyscan -t ed25519 <address> | gh secret set VPS_KNOWN_HOSTS
```

To take a key back, delete its line in `/home/hollowtide-deploy/.ssh/authorized_keys` on the server.

## Settings of the server

In `/etc/hollowtide/api.env`. After a change: `sudo hollowtide restart`.

| Name | Meaning |
|---|---|
| `NODE_ENV` | `production` |
| `HOST` | `127.0.0.1`, so that nobody gets past Caddy |
| `PORT` | `3101`, also named in `hollowtide.caddy` and `release` |
| `DATABASE_URL` | The socket of the local database. It holds no password |
| `JWT_SECRET` | Signs the access tokens. Made at random during setup. A new one makes every page fetch a new token, nobody is signed out for good |
| `TRUST_PROXY_HOPS` | `1`, because Caddy stands in front. With a wrong number the limits count the wrong address |

`LOCAL_DB_PORT` is only for development. For the workflow the four secrets above are all there is. [apps/api/.env.example](../apps/api/.env.example) lists every name.

## Set up a server

`deploy/server/setup.sh` turns a fresh Ubuntu 24.04 into this one. Run it again after changing anything in `deploy/server`: it touches neither secrets nor players nor releases.

```bash
tar -C deploy/server -cz . | ssh my-server 'rm -rf ~/hollowtide-setup && mkdir ~/hollowtide-setup && tar -xz -C ~/hollowtide-setup && sudo bash ~/hollowtide-setup/setup.sh'
```

Two things have to be right outside the server:

1. The A record of `htide.inibray.site` points to the public address of the server.
2. The firewall of the cloud lets TCP 80 and 443 in.

Caddy then fetches the certificate by itself and renews it. It tries again after every failure, but waits longer each time. `sudo systemctl restart caddy` makes it try at once.

For another domain, change it in `deploy/server/hollowtide.caddy` and in `.github/workflows/deploy.yml`.

### Newer Node

Change `NODE_VERSION` and `NODE_SHA256` in `setup.sh` (the sum is on nodejs.org beside the download), run it again, then `sudo hollowtide restart`. Ubuntu updates PostgreSQL by itself, Caddy comes with `sudo apt upgrade`.

## What to know

- **One process.** Duels, presence and the clocks live in memory, so never start a second game server beside the first.
- **Rules for the pages.** Caddy sends a strict Content-Security-Policy. The browser tests read it from the same file and fail when a page breaks it.
- **Pictures are kept for a day** by browsers and keep their names. A changed picture reaches everybody within that day. Scripts and styles get a new name with every change and arrive at once.

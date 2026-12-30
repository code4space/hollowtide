#!/usr/bin/env bash
# Makes a fresh Ubuntu ready for Hollowtide, or brings it up to date. Safe to run again:
# secrets, players and releases that are here already are never touched
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
NODE_VERSION=24.24.0
NODE_SHA256=e18f625c59096773a08eabc889e41a9b44a265478ca3ad36441b66f8216dde17
ROOT=/opt/hollowtide
SECRETS=/etc/hollowtide/api.env

say() { echo "== $*"; }
[[ $EUID -eq 0 ]] || { echo 'Run it with sudo' >&2; exit 1; }
[[ "$(uname -m)" == x86_64 ]] || { echo 'Made for x86_64' >&2; exit 1; }
export DEBIAN_FRONTEND=noninteractive

say 'Packages'
if [[ ! -f /etc/apt/sources.list.d/caddy-stable.list ]]; then
  curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  echo 'deb [signed-by=/usr/share/keyrings/caddy-stable-archive-keyring.gpg] https://dl.cloudsmith.io/public/caddy/stable/deb/debian any-version main' > /etc/apt/sources.list.d/caddy-stable.list
fi
apt-get -q update > /dev/null
apt-get -qy install --no-install-recommends postgresql caddy curl xz-utils > /dev/null

say "Node $NODE_VERSION, for this game only"
install -d -m 755 "$ROOT"
if [[ ! -x "$ROOT/node-$NODE_VERSION/bin/node" ]]; then
  archive="$(mktemp)"
  curl -fsSL "https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION-linux-x64.tar.xz" -o "$archive"
  echo "$NODE_SHA256  $archive" | sha256sum --check --quiet
  mkdir -p "$ROOT/node-$NODE_VERSION"
  tar -xJf "$archive" --strip-components=1 --no-same-owner -C "$ROOT/node-$NODE_VERSION"
  rm "$archive"
fi
ln -sfn "node-$NODE_VERSION" "$ROOT/node"

say 'Users and folders'
id hollowtide &> /dev/null || useradd --system --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin hollowtide
id hollowtide-deploy &> /dev/null || useradd --system --create-home --shell /bin/bash hollowtide-deploy
install -d -m 755 -o hollowtide-deploy -g hollowtide-deploy "$ROOT/releases" "$ROOT/assets"
install -d -m 700 -o hollowtide -g hollowtide /var/backups/hollowtide
install -d -m 700 -o hollowtide-deploy -g hollowtide-deploy /home/hollowtide-deploy/.ssh
# Owned by root, so a deploy key cannot let in others
[[ -f /home/hollowtide-deploy/.ssh/authorized_keys ]] || install -m 644 /dev/null /home/hollowtide-deploy/.ssh/authorized_keys
chown root:root /home/hollowtide-deploy /home/hollowtide-deploy/.ssh
chmod 755 /home/hollowtide-deploy /home/hollowtide-deploy/.ssh

say 'Database, reached only from this machine and without a password'
runuser -u postgres -- psql -tAc "select 1 from pg_roles where rolname = 'hollowtide'" | grep -q 1 || runuser -u postgres -- createuser --no-superuser --no-createdb --no-createrole hollowtide
runuser -u postgres -- psql -tAc "select 1 from pg_database where datname = 'hollowtide'" | grep -q 1 || runuser -u postgres -- createdb --owner=hollowtide --template=template0 --encoding=UTF8 hollowtide

say 'Secrets'
install -d -m 700 /etc/hollowtide
if [[ ! -f "$SECRETS" ]]; then
  (umask 077; cat > "$SECRETS" <<ENV
NODE_ENV=production
HOST=127.0.0.1
PORT=3101
TRUST_PROXY_HOPS=1
DATABASE_URL=socket://hollowtide@/var/run/postgresql/?db=hollowtide
JWT_SECRET=$(openssl rand -hex 48)
ENV
  )
fi

say 'Services'
install -d -m 755 /usr/local/lib/hollowtide
install -m 755 "$HERE/release" "$HERE/backup" /usr/local/lib/hollowtide/
install -m 755 "$HERE/hollowtide" /usr/local/bin/hollowtide
install -m 644 "$HERE"/hollowtide-api.service "$HERE"/hollowtide-backup.service "$HERE"/hollowtide-backup.timer /etc/systemd/system/
rule="$(mktemp)"
echo 'hollowtide-deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart hollowtide-api.service, /usr/bin/systemctl start hollowtide-backup.service' > "$rule"
visudo -cqf "$rule"
install -m 440 "$rule" /etc/sudoers.d/hollowtide
rm "$rule"
systemctl daemon-reload
systemctl enable --quiet hollowtide-api.service
systemctl enable --quiet --now hollowtide-backup.timer

say 'Web server'
install -d -m 755 /etc/caddy/sites
install -m 644 "$HERE/hollowtide.caddy" /etc/caddy/sites/hollowtide.caddy
if ! grep -q '^import sites/\*\.caddy' /etc/caddy/Caddyfile; then
  if [[ -z "$(dpkg --verify caddy | grep -F /etc/caddy/Caddyfile || true)" ]]; then
    # Nobody has changed the welcome page of the package
    cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.package
    echo 'import sites/*.caddy' > /etc/caddy/Caddyfile
  else
    printf '\nimport sites/*.caddy\n' >> /etc/caddy/Caddyfile
  fi
fi
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile &> /dev/null || { caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile; exit 1; }
systemctl reload-or-restart caddy

say 'Ready'

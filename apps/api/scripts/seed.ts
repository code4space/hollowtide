import { eq } from 'drizzle-orm';
import type { Role } from '@hollowtide/contracts';
import { loadConfig } from '../src/config.js';
import { ISLANDS } from '../src/content/islands.js';
import { JOURNEY } from '../src/content/journey.js';
import { SPECIES } from '../src/content/species.js';
import { TEMPERAMENT_IDS } from '../src/content/temperaments.js';
import { TREAT_IDS } from '../src/content/treats.js';
import { connect } from '../src/db/client.js';
import { localPortOf } from '../src/db/port.js';
import { creatures, islandProgress, players } from '../src/db/schema.js';
import { grantReward } from '../src/economy/ledger.js';
import { register } from '../src/modules/auth/service.js';
import { count, kinKey } from '../src/modules/journal/counters.js';
import { ACCOUNTS } from './seed/accounts.js';
import type { Scene } from './seed/parts.js';
import { SCENES } from './seed/scenes.js';

// npm run seed -- [username] [password] [level] [islands finished]
// npm run seed -- scenes [password] [only this one]
// npm run seed -- accounts [password] [only this one]
const [username = 'demo', password = 'long-enough-1', level, finished = '0'] = process.argv.slice(2);
// Only the throwaway database of npm run dev
const { db, close } = connect(`postgres://postgres:local@127.0.0.1:${localPortOf(process.env)}/postgres`);
const signUp = async (name: string) => (await register(db, loadConfig({ NODE_ENV: 'development' }), { username: name, password })).response.player;

const SETS: Record<string, Scene[]> = { scenes: SCENES, accounts: ACCOUNTS };
if (SETS[username]) {
  for (const { username: name, shows, build } of SETS[username].filter(({ username: name }) => !level || name === level)) {
    const [taken] = await db.select({ id: players.id }).from(players).where(eq(players.username, name));
    if (taken) { console.log(`${name}: already there, left as it is`); continue; }
    const { id } = await signUp(name);
    await db.transaction((tx) => build(tx, id));
    console.log(`${name}: ${shows}`);
  }
  await close();
  process.exit(0);
}

const ROLES: Role[] = ['Tanker', 'Combat', 'Support'];

const player = await signUp(username);
await db.transaction(async (tx) => {
  const top = Number(level ?? 30);
  const rows = await tx.insert(creatures).values(SPECIES.map((species, i) => {
    const own = Math.max(1, top - (i % 7) * 2);
    return { playerId: player.id, speciesId: species.id, level: own, star: Math.min(5, Math.max(Math.ceil(own / 30), 1 + (i % 3))), temperament: TEMPERAMENT_IDS[i % TEMPERAMENT_IDS.length]! };
  })).returning();
  await grantReward(tx, player.id, { draw: 60, reed: 60, shell: 40, pearl: 20, moon: 5, dust: 3000, shard: 400, bell: 3, wick: 3, glass: 3, feather: 3, drop: 3, ...Object.fromEntries(TREAT_IDS.map((treat) => [treat, 20])) }, 'seed', 'seed');
  await count(tx, player.id, Object.fromEntries(SPECIES.map(({ id }) => [kinKey(id), 1])));
  const speciesOf = new Map(SPECIES.map((species) => [species.id, species]));
  const strongest = [...rows].sort((a, b) => b.level - a.level || speciesOf.get(b.speciesId)!.tier - speciesOf.get(a.speciesId)!.tier);
  const loadout = ROLES.map((role) => strongest.find(({ speciesId }) => speciesOf.get(speciesId)!.role === role)!.id);
  const done = ISLANDS.slice(0, Number(finished));
  if (done.length) {
    await tx.insert(islandProgress).values(done.map(({ id, nodes }) =>
      ({ playerId: player.id, islandId: id, cleared: nodes.map((node) => node.id), revealed: nodes.filter(({ hidden }) => hidden).map((node) => node.id), completed: true })));
  }
  await tx.update(players).set({ starterTaken: true, loadout, journeyStep: JOURNEY.length }).where(eq(players.id, player.id));
});
await close();
console.log(`Seeded ${username} with ${SPECIES.length} driftkin around level ${level ?? 30}`);

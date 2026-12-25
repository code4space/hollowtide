import { eq } from 'drizzle-orm';
import { connect } from '../src/db/client.js';
import { localPortOf } from '../src/db/port.js';
import { players } from '../src/db/schema.js';
import { finishGuide } from './seed/guide.js';

// npm run skip-guide -- <username>
const [username = ''] = process.argv.slice(2);
// Only the throwaway database of npm run dev
const { db, close } = connect(`postgres://postgres:local@127.0.0.1:${localPortOf(process.env)}/postgres`);
const [player] = await db.select({ id: players.id }).from(players).where(eq(players.username, username));
if (player) await finishGuide(db, player.id);
await close();
if (!player) { console.error(`Nobody is called ${username}`); process.exit(1); }

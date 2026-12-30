import { loadConfig } from '../config.js';
import { adminName } from '../contracts/admin-schemas.js';
import { connect } from '../db/client.js';
import { localPortOf } from '../db/port.js';
import { writeLine } from '../modules/admin/audit.js';
import { invite, renew, SETUP_HOURS } from '../modules/admin/staff.js';

// admin add <name>      a new owner, who chooses the password with the code
// admin code <name>     a new code for somebody who lost theirs
const [task, ...words] = process.argv.slice(2);
const name = adminName.safeParse(words.join(' '));
if (!['add', 'code'].includes(task ?? '') || !name.success) {
  console.error('Use: admin add <name>  or  admin code <name>');
  process.exit(1);
}
try { process.loadEnvFile(); } catch { /* .env is optional */ }
const { databaseUrl } = loadConfig();
const { db, close } = connect(databaseUrl ?? `postgres://postgres:local@127.0.0.1:${localPortOf(process.env)}/postgres`);
try {
  const setup = await db.transaction(async (tx) => {
    const issued = task === 'add' ? await invite(tx, name.data, 'owner') : await renew(tx, name.data);
    await writeLine(tx, {
      admin: { id: null, name: 'command line', address: '' }, action: task === 'add' ? 'staff.add' : 'staff.code',
      summary: task === 'add' ? `Invited ${issued.name} as Owner` : `Issued a new setup code for ${issued.name}`, reason: 'On the server itself',
    });
    return issued;
  });
  console.log(`\nSetup code for ${setup.name}: ${setup.code}\n\nOpen /admin/setup within ${SETUP_HOURS} hours, type the code and choose a password.\nThe code works once and is not shown again.\n`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
await close();

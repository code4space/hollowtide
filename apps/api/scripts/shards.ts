import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';

// The machine is shared with others, SIM_WORKERS=9 asks for more
const WORKERS = Number(process.env.SIM_WORKERS) || Math.max(1, Math.min(3, Math.floor(availableParallelism() / 2)));

export interface Shard { index: number; of: number }
const read = (text = ''): Shard | null => {
  const [index, of] = text.split('/').map(Number);
  return of ? { index: index!, of } : null;
};

// Runs the same script again for every part, each prints its rows as JSON
export async function sharded<Row>(args: string[], part: string | undefined, work: (shard: Shard) => Row[]): Promise<Row[] | null> {
  const shard = read(part);
  if (shard) { console.log(JSON.stringify(work(shard))); return null; }
  const parts = await Promise.all(Array.from({ length: WORKERS }, (_, index) => new Promise<Row[]>((resolve, reject) => {
    const child = spawn(process.execPath, [...process.execArgv, process.argv[1]!, ...args, `${index}/${WORKERS}`], { stdio: ['ignore', 'pipe', 'inherit'] });
    let output = '';
    child.stdout.on('data', (chunk) => { output += String(chunk); });
    child.on('close', (code) => (code ? reject(new Error(`Part ${index} failed`)) : resolve(JSON.parse(output) as Row[])));
  })));
  return parts.flat();
}

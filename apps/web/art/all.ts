// Usage: npm run art [-- creature or person ids]
import { spawn } from 'node:child_process'
import { globSync } from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const LANES = 4
const CREATURES = 'build.ts'

const run = (script: string, args: string[] = []) => new Promise<void>((done, fail) => {
  spawn(process.execPath, [path.join(HERE, script), ...args], { stdio: 'inherit' })
    .on('error', fail)
    .on('exit', (code) => (code === 0 ? done() : fail(new Error(`${script} stopped with ${code}`))))
})

const ids = process.argv.slice(2)
if (ids.length) await run(CREATURES, ids)
else {
  const rest = globSync('**/build.ts', { cwd: HERE }).filter((script) => script !== CREATURES)
  await Promise.all(Array.from({ length: LANES }, async () => {
    for (let script = rest.pop(); script; script = rest.pop()) await run(script)
  }))
  // Last, since it fills the machine by itself
  await run(CREATURES)
}

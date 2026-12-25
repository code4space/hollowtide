// Runs the checks side by side and prints only what failed
import { spawn } from 'node:child_process'

const CHECKS = {
  'types-api': ['npm run typecheck -w @hollowtide/contracts', 'npm run typecheck -w @hollowtide/api'],
  'types-web': ['npm run typecheck -w @hollowtide/web'],
  lint: ['npm run lint -w @hollowtide/web'],
  unit: ['npm run test:unit -w @hollowtide/api'],
  web: ['npm run test -w @hollowtide/web'],
  integration: ['npm run test:integration -w @hollowtide/api'],
}
const asked = process.argv.slice(2)
const names = asked.length ? asked : Object.keys(CHECKS)

const run = (command) => new Promise((resolve) => {
  let output = ''
  const child = spawn(command, { shell: true })
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => { output += chunk })
  child.on('exit', (code) => resolve({ code, output }))
})
const summary = (output) => output.split('\n').filter((line) => /^\s*(Test Files|Tests)\s/.test(line)).map((line) => line.trim()).join(', ')

const results = await Promise.all(names.map(async (name) => {
  const started = Date.now()
  for (const command of CHECKS[name]) {
    const { code, output } = await run(command)
    if (code) return { name, ok: false, output }
    var last = output
  }
  return { name, ok: true, note: `${((Date.now() - started) / 1000).toFixed(0)}s ${summary(last)}` }
}))
for (const { name, ok, note, output } of results) console.log(ok ? `ok    ${name} ${note}` : `FAIL  ${name}\n${output.split('\n').filter((line) => !line.startsWith('Not implemented')).slice(-70).join('\n')}`)
process.exit(results.every(({ ok }) => ok) ? 0 : 1)

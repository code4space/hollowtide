// Makes release/release.tar.gz and release/id: everything the server needs, nothing to install there
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const OUT = path.join(ROOT, 'release')
const STAGE = path.join(OUT, 'stage')
const WORTH_SQUEEZING = /\.(js|css|html|json|svg|txt|webmanifest)$/
const SMALL = 1024

const run = (command, args, cwd = ROOT) => execFileSync(command, args, { cwd, stdio: ['ignore', 'inherit', 'inherit'], shell: process.platform === 'win32' && command === 'npm' })
const ask = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim()
const node = (tool, args, cwd) => run(process.execPath, [path.join(ROOT, 'node_modules', tool), ...args], path.join(ROOT, cwd))
const filesIn = (folder) => readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name))

if (ask('status', '--porcelain') && !process.argv.includes('--dirty')) throw new Error('Commit first, so that every release can be found again')
const now = new Date().toISOString().replace(/[-:]/g, '')
const id = `${now.slice(0, 8)}-${now.slice(9, 15)}-${ask('rev-parse', '--short=10', 'HEAD')}`

rmSync(OUT, { recursive: true, force: true })
mkdirSync(path.join(STAGE, 'apps/api'), { recursive: true })

node('typescript/bin/tsc', ['-p', 'tsconfig.build.json', '--outDir', path.join(STAGE, 'apps/api/dist')], 'apps/api')
node('vite/bin/vite.js', ['build', '--outDir', path.join(STAGE, 'web'), '--logLevel', 'warn'], 'apps/web')
cpSync(path.join(ROOT, 'apps/api/migrations'), path.join(STAGE, 'apps/api/migrations'), { recursive: true })

// The lock file covers every workspace, so npm wants to see all of them
for (const file of ['package.json', 'package-lock.json', 'apps/api/package.json', 'apps/web/package.json', 'packages/contracts/package.json']) cpSync(path.join(ROOT, file), path.join(STAGE, file))
run('npm', ['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund', '--workspace', '@hollowtide/api', '--loglevel', 'error'], STAGE)
const links = path.join(STAGE, 'node_modules/@hollowtide')
if (existsSync(links)) {
  for (const name of readdirSync(links)) if (lstatSync(path.join(links, name)).isSymbolicLink()) unlinkSync(path.join(links, name))
  rmSync(links, { recursive: true })
}
for (const left of ['apps/web', 'packages']) rmSync(path.join(STAGE, left), { recursive: true, force: true })

for (const file of filesIn(path.join(STAGE, 'web'))) {
  const content = readFileSync(file)
  // Caddy tells versions apart by time and size, so the same content gets the same time
  const time = Date.UTC(2020, 0, 1) / 1000 + createHash('sha256').update(content).digest().readUInt32BE(0) % 150_000_000
  const written = [file]
  if (WORTH_SQUEEZING.test(file) && content.length > SMALL) {
    writeFileSync(`${file}.br`, brotliCompressSync(content, { params: { [constants.BROTLI_PARAM_SIZE_HINT]: content.length } }))
    writeFileSync(`${file}.gz`, gzipSync(content, { level: 9 }))
    written.push(`${file}.br`, `${file}.gz`)
  }
  for (const each of written) utimesSync(each, time, time)
}

writeFileSync(path.join(OUT, 'id'), `${id}\n`)
run('tar', ['-czf', '../release.tar.gz', '.'], STAGE)
console.log(`Release ${id}, ${(lstatSync(path.join(OUT, 'release.tar.gz')).size / 1024 / 1024).toFixed(1)} MB`)

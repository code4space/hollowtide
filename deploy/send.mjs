// Sends the release that build.mjs made: npm run release:send -- <ssh host>
import { spawnSync } from 'node:child_process'
import { openSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const host = process.argv[2]
if (!host) throw new Error('Name the server as ssh knows it: npm run release:send -- my-server')
const inRelease = (name) => fileURLToPath(new URL(`../release/${name}`, import.meta.url))
const id = readFileSync(inRelease('id'), 'utf8').trim()
const { status } = spawnSync('ssh', [host, `sudo -u hollowtide-deploy /usr/local/lib/hollowtide/release deploy ${id}`], { stdio: [openSync(inRelease('release.tar.gz')), 'inherit', 'inherit'] })
process.exitCode = status ?? 1

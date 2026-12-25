import { spawn } from 'node:child_process'

const run = (workspace) => spawn('npm', ['run', 'dev', '-w', workspace], { stdio: 'inherit', shell: process.platform === 'win32' })
const running = ['@hollowtide/api', '@hollowtide/web'].map(run)
const stop = () => running.forEach((child) => child.kill())
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
running.forEach((child) => child.on('exit', stop))

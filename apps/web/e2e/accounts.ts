import { execFile } from 'node:child_process'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { expect, type Page } from '@playwright/test'

export const PASSWORD = 'long-enough-1'

const API = resolve(process.env.API_DIR ?? '../api')
// Workspaces keep it further up
const tsx = () => createRequire(resolve(API, 'package.json')).resolve('tsx/cli')

export const newName = () => `e2e_${crypto.randomUUID().slice(0, 8)}`

// Writes into the throwaway database of the server under test
export async function runInApi(script: 'seed' | 'skip-guide', ...args: string[]) {
  if (process.env.API_URL && !process.env.LOCAL_DB_PORT) throw new Error('API_URL needs its LOCAL_DB_PORT')
  await promisify(execFile)(process.execPath, [tsx(), `scripts/${script}.ts`, ...args], { cwd: API, env: process.env })
}

// Signs up behind the scenes, before the first step or behind the last one
export async function enroll(page: Page, step?: string): Promise<string> {
  const username = newName()
  const answer = await page.request.post('/api/auth/register', { data: { username, password: PASSWORD }, headers: { 'x-requested-with': 'game' } })
  expect(answer.ok()).toBe(true)
  await runInApi('skip-guide', username, ...(step ? [step] : []))
  return username
}

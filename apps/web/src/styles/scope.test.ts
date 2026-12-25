import { readdirSync, readFileSync } from 'node:fs'
import { join, sep } from 'node:path'
import { expect, it } from 'vitest'

const sheets = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.css'))
// Shared styles may be extended anywhere
const areaOf = (file: string) => {
  const [first, second] = file.split(sep)
  return first === 'features' ? second! : 'shared'
}
const read = (file: string) => readFileSync(join('src', file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

function ownersOf(namesIn: (css: string) => string[]) {
  const owners = new Map<string, Set<string>>()
  for (const file of sheets) for (const name of namesIn(read(file))) owners.set(name, (owners.get(name) ?? new Set()).add(areaOf(file)))
  return [...owners].map(([name, areas]) => ({ name, areas: [...areas] }))
}

// Loaded sheets stay when the player moves on
it('never styles one class from two screens', () => {
  const classes = ownersOf((css) => [...css.matchAll(/([^{}]+)\{/g)].flatMap(([, selectors]) => selectors!.split(',').flatMap((one) => /^\s*\.([\w-]+)/.exec(one)?.[1] ?? [])))
  expect(classes.length).toBeGreaterThan(100)
  expect(classes.filter(({ areas }) => areas.length > 1 && !areas.includes('shared'))).toEqual([])
})

it('never names two animations alike', () => {
  const frames = ownersOf((css) => [...css.matchAll(/@keyframes ([\w-]+)/g)].map(([, name]) => name!))
  expect(frames.filter(({ areas }) => areas.length > 1)).toEqual([])
})

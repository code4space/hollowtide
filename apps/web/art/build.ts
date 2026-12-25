// Usage: npm run art [-- creature or person ids] [--life] [--lanes=3]
import { mkdirSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import path from 'node:path'
import { isMainThread, Worker, workerData } from 'node:worker_threads'
import type { Creature } from './kit/rig.ts'
import { CREATURES } from './creatures/index.ts'
import { PEOPLE } from './people/cast.ts'
import { encodePng, type Canvas } from './kit/png.ts'
import { renderIcon, renderLife, renderPortrait, renderSheet, type Wardrobe } from './kit/render.ts'
import { outfitOf } from './outfits/index.ts'

const PUBLIC = path.join(import.meta.dirname, '../public')
const save = (file: string, image: Canvas) => {
  const target = path.join(PUBLIC, file)
  mkdirSync(path.dirname(target), { recursive: true })
  writeFileSync(target, encodePng(image))
}


function build(creature: Creature, folder: string, lifeOnly: boolean, wardrobe?: Wardrobe) {
  save(`${folder}/life.png`, renderLife(creature, wardrobe))
  if (lifeOnly) return
  save(`${folder}/sheet.png`, renderSheet(creature, wardrobe))
  save(`${folder}/portrait.png`, renderPortrait(creature, 144, wardrobe))
  save(`${folder}/icon.png`, renderIcon(creature, 48, wardrobe))
}

interface Job { ids: string[]; lifeOnly: boolean }

if (isMainThread) {
  const [flags, wanted] = [process.argv.slice(2).filter((word) => word.startsWith('--')), process.argv.slice(2).filter((word) => !word.startsWith('--'))]
  const lifeOnly = flags.includes('--life')
  const ids = [...CREATURES, ...(lifeOnly ? [] : PEOPLE)].map(({ id }) => id).filter((id) => !wanted.length || wanted.includes(id))
  const asked = Number(flags.find((flag) => flag.startsWith('--lanes='))?.slice(8)) || Math.floor(availableParallelism() / 2)
  const lanes = Math.min(ids.length, Math.max(1, asked))
  await Promise.all(Array.from({ length: lanes }, (_, lane) => new Promise<void>((done, fail) => {
    const job: Job = { ids: ids.filter((_, i) => i % lanes === lane), lifeOnly }
    new Worker(new URL(import.meta.url), { workerData: job }).on('error', fail).on('exit', () => done())
  })))
  console.log(`Built ${ids.length} sculptures`)
} else {
  const { ids, lifeOnly } = workerData as Job
  for (const id of ids) {
    const person = PEOPLE.find((item) => item.id === id)
    if (person) {
      save(`people/${id}.png`, renderPortrait(person, 96))
      continue
    }
    const creature = CREATURES.find((item) => item.id === id)!
    const outfit = outfitOf(id)
    build(creature, `creatures/${id}`, lifeOnly)
    if (outfit?.skin) build(creature, `creatures/${id}/skin`, lifeOnly, { outfit, skin: true })
    if (outfit?.wear) build(creature, `creatures/${id}/wear`, lifeOnly, { outfit, layer: 'worn' })
  }
}

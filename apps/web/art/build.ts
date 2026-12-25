// Usage: npm run art [-- creature or person ids]
import { mkdirSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import path from 'node:path'
import { isMainThread, Worker, workerData } from 'node:worker_threads'
import { CREATURES } from './creatures/index.ts'
import { PEOPLE } from './people/cast.ts'
import { encodePng, type Canvas } from './kit/png.ts'
import { renderIcon, renderLife, renderPortrait, renderSheet } from './kit/render.ts'
import { outfitOf } from './outfits/index.ts'

const PUBLIC = path.join(import.meta.dirname, '../public')
const save = (file: string, image: Canvas) => {
  const target = path.join(PUBLIC, file)
  mkdirSync(path.dirname(target), { recursive: true })
  writeFileSync(target, encodePng(image))
}

if (isMainThread) {
  const wanted = process.argv.slice(2)
  const ids = [...CREATURES, ...PEOPLE].map(({ id }) => id).filter((id) => !wanted.length || wanted.includes(id))
  const lanes = Math.min(ids.length, Math.max(1, Math.floor(availableParallelism() / 2)))
  await Promise.all(Array.from({ length: lanes }, (_, lane) => new Promise<void>((done, fail) => {
    new Worker(new URL(import.meta.url), { workerData: ids.filter((_, i) => i % lanes === lane) }).on('error', fail).on('exit', () => done())
  })))
  console.log(`Built ${ids.length} sculptures`)
} else {
  for (const id of workerData as string[]) {
    const person = PEOPLE.find((item) => item.id === id)
    if (person) {
      save(`people/${id}.png`, renderPortrait(person, 96))
      continue
    }
    const creature = CREATURES.find((item) => item.id === id)!
    save(`creatures/${id}/sheet.png`, renderSheet(creature))
    save(`creatures/${id}/portrait.png`, renderPortrait(creature, 144))
    save(`creatures/${id}/icon.png`, renderIcon(creature, 48))
    save(`creatures/${id}/life.png`, renderLife(creature))
    const outfit = outfitOf(id)
    if (outfit?.skin) {
      const skin = { outfit, skin: true }
      save(`creatures/${id}/skin/sheet.png`, renderSheet(creature, skin))
      save(`creatures/${id}/skin/life.png`, renderLife(creature, skin))
      save(`creatures/${id}/skin/portrait.png`, renderPortrait(creature, 144, skin))
      save(`creatures/${id}/skin/icon.png`, renderIcon(creature, 48, skin))
    }
    if (outfit?.wear) {
      const worn = { outfit, layer: 'worn' as const }
      save(`creatures/${id}/wear/sheet.png`, renderSheet(creature, worn))
      save(`creatures/${id}/wear/life.png`, renderLife(creature, worn))
      save(`creatures/${id}/wear/portrait.png`, renderPortrait(creature, 144, worn))
      save(`creatures/${id}/wear/icon.png`, renderIcon(creature, 48, worn))
    }
  }
}

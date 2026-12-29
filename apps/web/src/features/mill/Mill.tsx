import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { MillView, MillWorkerView, PlayerView, Resource } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { useOwnSounds } from '../../audio/OwnSounds'
import { useVoices } from '../../audio/useVoices'
import { useShortcuts } from '../../input'
import { emblemOf } from '../../lib/art'
import { whoIs } from '../../life/who'
import { toast } from '../../ui/toast'
import { firstColors } from '../hub/scene/firstColors'
import { hourNow } from '../hub/scene/light'
import { wishes } from '../hub/scene/useStage'
import { useClearing, useViewport } from '../hub/viewport'
import { useNow } from '../journal/time'
import { teacherOf } from './candidates'
import { Board } from './hud/Board'
import { Hands } from './hud/Hands'
import { Plate } from './hud/Plate'
import { Welcome } from './hud/Welcome'
import { useKept } from './keeping'
import { ReadDialog } from './read/ReadDialog'
import type { Posted } from './scene/hand'
import { useMillStage } from './scene/useMillStage'
import { Homecoming } from './sheets/Homecoming'
import { RaiseSheet } from './sheets/RaiseSheet'
import { SendSheet } from './sheets/SendSheet'
import { WorkerSheet } from './sheets/WorkerSheet'
import { useHousehold } from './useHousehold'
import './mill.css'
import './sheets.css'

// A shift, or an empty place
export type Lit = string | null
type Sheet = { kind: 'send' } | { kind: 'raise' } | { kind: 'read' } | { kind: 'worker'; id: string } | { kind: 'home'; workers: readonly MillWorkerView[]; porch: string | null }
const CLOCK = 10_000
const RAISING = 380

const postedOf = ({ id, creature, program, ready }: MillWorkerView): Posted => ({
  id, program, ready, element: creature.species.elements[0]!, being: { id: creature.id, sprite: creature.species.sprite, who: whoIs(creature) },
})

export function Mill({ mill, player }: { mill: MillView; player: PlayerView }) {
  const { width, height } = useViewport()
  const [canvas, root, dock] = [useRef<HTMLCanvasElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)]
  const { inset } = useClearing(root, dock)
  const { stage, failed } = useMillStage(canvas)
  const now = useNow(CLOCK)
  const hour = wishes().hour ?? hourNow()
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [lit, setLit] = useState<Lit>(null)
  const [kept, keep] = useKept(player.id)
  const household = useHousehold(player)
  const { workers, level, places, upgrade } = mill
  const close = () => setSheet(null)
  const sounds = useOwnSounds()
  const raising = useRef(0)
  useEffect(() => () => clearTimeout(raising.current), [])

  // As text, so only real news counts
  const posted = JSON.stringify(workers.map(postedOf))
  useVoices(useMemo(() => workers.map(({ creature: { species, bond } }) => ({ form: species.sprite, own: bond.look.voice })), [workers]))
  useEffect(() => stage?.set({ level, places, hour: Math.round(hour * 20) / 20 }), [stage, level, places, hour])
  useEffect(() => stage?.frame({ width, height, inset }), [stage, width, height, inset])
  useEffect(() => void stage?.invite(JSON.parse(posted) as Posted[]), [stage, posted])

  const ready = workers.filter((worker) => worker.ready)
  const free = places - workers.length
  const canRaise = upgrade !== null && (Object.entries(upgrade.cost) as [Resource, number][]).every(([resource, price]) => player.balances[resource] >= price)
  const welcome = (home: readonly MillWorkerView[]) => setSheet({ kind: 'home', workers: home, porch: stage?.porch() ?? null })
  const openWorker = (worker: MillWorkerView) => (worker.ready ? welcome([worker]) : setSheet({ kind: 'worker', id: worker.id }))
  const send = () => setSheet({ kind: 'send' })
  const allHome = () => { if (ready.length) welcome(ready) }
  const seats = Object.fromEntries(Array.from({ length: places }, (_, seat) => [String(seat + 1), {
    label: workers[seat] ? `Look after ${workers[seat].creature.species.name}` : 'Send somebody to work', run: () => (workers[seat] ? openWorker(workers[seat]) : send()),
  }]))
  useShortcuts({
    ...seats, ...(ready.length > 0 && { h: { label: 'Bring home whoever is done', run: allHome } }),
    ...(upgrade && { m: { label: 'Mend the mill', run: () => setSheet({ kind: 'raise' }) } }), b: { label: 'Read a book to somebody', run: () => setSheet({ kind: 'read' }) },
  }, { title: 'The Tide Mill', active: sheet === null && kept.welcomed })

  const ceilingFor = useCallback((id: string) => teacherOf(household.crew, id)?.level ?? 0, [household.crew])
  function raised(next: number) {
    close()
    // The dialog has to be out of the way
    raising.current = window.setTimeout(() => {
      stage?.celebrate()
      sounds.play('millMended')
    }, RAISING)
    toast(`The mill stands a little straighter. Level ${next}.`, { icon: emblemOf('mill', true), tone: 'good' })
  }
  function sent() {
    close()
    sounds.play('millOff')
  }
  // Called home on another device while the sheet was open
  const looked = sheet?.kind === 'worker' ? workers.find(({ id }) => id === sheet.id) : undefined
  const gone = sheet?.kind === 'worker' && !looked

  return (
    <div className="mill" ref={root} style={{ background: firstColors(hour) }}>
      <div className="mill-scene">
        <canvas ref={canvas} data-ready={stage !== null} aria-hidden />
        {stage && <Hands stage={stage} shy={!kept.welcomed} mill={mill} lit={lit} onLight={setLit} onWorker={openWorker} onEmpty={send} />}
      </div>
      <Plate mill={mill} canRaise={canRaise} onRaise={() => setSheet({ kind: 'raise' })} onRead={() => setSheet({ kind: 'read' })} />
      <div className="mill-dock" ref={dock}>
        {kept.welcomed ? <Board mill={mill} now={now} lit={lit} onLight={setLit} onWorker={openWorker} onEmpty={send} onAllHome={allHome} /> : <Welcome onDone={() => keep({ welcomed: true })} />}
      </div>
      {!stage && !failed && <p className="sr-only" role="status">The mill is waking up</p>}
      {sheet?.kind === 'send' && free > 0 && (
        <SendSheet mill={mill} player={player} household={household} kept={kept} onKeep={keep} onClose={close} onSent={sent} />
      )}
      {looked && <WorkerSheet worker={looked} program={mill.programs.find(({ id }) => id === looked.program)!} now={now} onClose={close} onHome={() => welcome([looked])} />}
      {gone && <Vanished onSeen={close} />}
      {sheet?.kind === 'send' && free <= 0 && <Shut onSeen={close} />}
      {sheet?.kind === 'home' && <Homecoming workers={sheet.workers} porch={sheet.porch} ceilingFor={ceilingFor} onClose={close} onAgain={sent} />}
      {sheet?.kind === 'raise' && upgrade && <RaiseSheet upgrade={upgrade} balances={player.balances} onRaised={raised} onClose={close} />}
      {sheet?.kind === 'read' && <ReadDialog onClose={close} />}
    </div>
  )
}

// The last place was taken, here or on another device
function Shut({ onSeen }: { onSeen: () => void }) {
  useEffect(onSeen, [onSeen])
  return null
}

function Vanished({ onSeen }: { onSeen: () => void }) {
  useEffect(() => {
    audio.play('shut')
    toast('It has come home already.')
    onSeen()
  }, [onSeen])
  return null
}

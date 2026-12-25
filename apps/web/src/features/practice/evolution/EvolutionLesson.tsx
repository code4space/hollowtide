import { useEffect, useRef, useState } from 'react'
import type { EvolutionNeedKind, PracticeResult } from '@hollowtide/contracts'
import { useFinishPracticeMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { personOf, uiIcon } from '../../../lib/art'
import { prefersReducedMotion } from '../../../lib/motion'
import { Familiar, type Prompt } from '../../../life/Familiar'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { Screen } from '../../../ui/Screen'
import { ErrorAlert } from '../../../ui/states'
import { Choice } from '../../roster/evolution/Choice'
import { giftChanges, isComparable, statChange, type ComparablePath } from '../../roster/evolution/compare'
import { STAT_NAMES } from '../../roster/creature/temperament'
import { LessonEnd } from '../end/LessonEnd'
import { DEEDS, kindsIn, LINE, NO_TAPS, purseOf, rehearse, tapsFor, type Taps } from './rehearsal'
import { Way } from './Way'
import './rehearsal.css'

// As long as --motion-slow
const SWAP_MS = 900
const CHANGE_MS = 1500

const SAYS = [
  { waits: 'It wants to be more than this. The knots say what it is waiting for. Help it.', ready: 'Hear that? It stirs. Open the path, and look before you say yes.' },
  { waits: 'Some time later. Now there are two ways, and it can only walk one of them.', ready: 'Both are open. Compare them, and take your time. It cannot walk back.' },
] as const

// What it became, and what it was
function Grown({ path, chapter, onNext }: { path: ComparablePath; chapter: number; onNext: () => void }) {
  const before = LINE[chapter]!
  const gains = statChange(before.stats, path.changes.stats).filter(({ gain }) => gain !== 0)
  const gifts = giftChanges(before, path.changes).filter(({ fate }) => fate !== 'same')
  return (
    <section className="pixel panel grown" aria-labelledby="grown-title" data-testid="grown">
      <h2 id="grown-title">{before.species.name} is {path.species.name} now</h2>
      <ul className="grown-stats" aria-label="Strength">
        {gains.map(({ stat, before: old, after, gain }) => <li key={stat} data-way={gain > 0 ? 'up' : 'down'}><span>{STAT_NAMES[stat]}</span> <s>{old}</s> <b className="num">{after}</b></li>)}
      </ul>
      <ul className="grown-gifts" aria-label="Abilities">
        {gifts.map(({ kind, fate, after }) => <li key={kind}><b>{fate === 'new' ? 'New' : 'Grown'}</b> {after.name}</li>)}
      </ul>
      <p className="muted">Its level, its name and what it thinks of you are the same as before.</p>
      <Button weight="primary" onClick={onNext} data-testid="grown-next">{chapter === 0 ? 'Let some time pass' : 'I see'}</Button>
    </section>
  )
}

export function EvolutionLesson() {
  const [finish, { error }] = useFinishPracticeMutation()
  const [result, setResult] = useState<PracticeResult | null>(null)
  const [chapter, setChapter] = useState<0 | 1>(0)
  const [taps, setTaps] = useState<Taps>(NO_TAPS)
  const [prompt, setPrompt] = useState<Prompt | null>(null)
  const [opened, setOpened] = useState<number | null>(null)
  const [became, setBecame] = useState<ComparablePath | null>(null)
  const [stage, setStage] = useState<'waits' | 'changes' | 'grown'>('waits')
  const page = useRef<HTMLDivElement>(null)

  const creature = rehearse(LINE[chapter], taps)
  const ready = creature.evolutions.every((path) => path.ready)
  const purse = purseOf(creature)
  const species = stage === 'grown' && became ? became.species : creature.species

  useEffect(() => {
    if (ready) audio.play('notify')
  }, [ready])
  useEffect(() => {
    if (stage !== 'changes') return
    const quick = prefersReducedMotion()
    audio.play('riser')
    const timer = setTimeout(() => {
      audio.jingle('evolved')
      setStage('grown')
    }, quick ? 0 : SWAP_MS)
    return () => clearTimeout(timer)
  }, [stage])
  useEffect(() => {
    if (stage === 'grown') page.current?.querySelector<HTMLElement>('.grown .btn')?.focus({ preventScroll: true })
  }, [stage])

  function tie(kind: EvolutionNeedKind) {
    const count = (taps[kind] ?? 0) + 1
    if (count > tapsFor(creature, kind)) return
    audio.play(count === tapsFor(creature, kind) ? 'claim' : 'tick')
    setTaps({ ...taps, [kind]: count })
    setPrompt({ kind: DEEDS[kind]?.react ?? 'liked', key: `${chapter}-${kind}-${count}` })
  }
  function become(speciesId: number) {
    const path = creature.evolutions.filter(isComparable).find((one) => one.speciesId === speciesId)
    if (!path) return
    setOpened(null)
    setBecame(path)
    setPrompt({ kind: 'evolve', key: `${chapter}-evolve` })
    setStage('changes')
  }
  async function goOn() {
    if (chapter === 0) {
      setChapter(1)
      setTaps(NO_TAPS)
      setBecame(null)
      return setStage('waits')
    }
    const { data } = await finish('evolution')
    if (data) setResult(data)
  }
  function again() {
    setResult(null)
    setChapter(0)
    setTaps(NO_TAPS)
    setBecame(null)
    setPrompt(null)
    setStage('waits')
  }

  if (result && became) {
    return (
      <Screen title="Growing Up" back="/practice" testId="screen-evolution-lesson" scene="battle/drybell" track="cove">
        <LessonEnd lesson="evolution" team={[became.species.sprite]} balances={result.balances} onAgain={again} />
      </Screen>
    )
  }

  return (
    <Screen title="Growing Up" back="/practice" testId="screen-evolution-lesson" scene="battle/drybell" track="cove">
      <div ref={page} className="rehearsal" data-stage={stage}>
        <p className="banner rehearsal-ribbon">Rehearsal. Nothing is spent.</p>
        <div className="rehearsal-stage" style={{ '--change': `${CHANGE_MS}ms` } as React.CSSProperties}>
          <span className="rehearsal-body"><Familiar key={species.sprite} form={species.sprite} seed="rehearsal" nature="protective" rank={2} react={stage === 'grown' ? { kind: 'win', key: species.sprite } : prompt} /></span>
          {stage !== 'waits' && <span key={chapter} className="rehearsal-flash" aria-hidden />}
          <p className="pill">{species.name} <span className="num">Lv.{creature.level}</span></p>
        </div>
        {stage === 'grown' && became
          ? <Grown path={became} chapter={chapter} onNext={() => void goOn()} />
          : (
              <section className="pixel panel rehearsal-slip" inert={stage === 'changes' || undefined}>
                <p className="rehearsal-says" role="status"><img src={personOf('perrin')} alt="" width={48} height={48} draggable={false} /><span><strong>Perrin</strong> {SAYS[chapter][ready ? 'ready' : 'waits']}</span></p>
                {!ready && (
                  <div className="rehearsal-deeds" role="group" aria-label="What you do for it">
                    {kindsIn(creature).map((kind) => {
                      const [done, needed] = [taps[kind] ?? 0, tapsFor(creature, kind)]
                      return (
                        <Button key={kind} tone="blue" aria-disabled={done >= needed || undefined} onClick={() => tie(kind)} data-testid={`deed-${kind}`}>
                          {done >= needed && <Icon src={uiIcon('check')} />}
                          {DEEDS[kind]?.label ?? 'Help it'}
                          <span className="rehearsal-pips" role="img" aria-label={`${done} of ${needed}`}>{Array.from({ length: needed }, (_, index) => <i key={index} data-done={index < done} />)}</span>
                        </Button>
                      )
                    })}
                  </div>
                )}
                <ul className="ways" data-count={creature.evolutions.length} aria-label="Where it could go">
                  {creature.evolutions.map((path, index) => <Way key={path.speciesId} path={path} purse={purse} isFirst={index === 0} onOpen={() => setOpened(path.speciesId)} />)}
                </ul>
              </section>
            )}
        <ErrorAlert error={error} />
      </div>
      {opened !== null && <Choice creature={creature} balances={purse} first={opened} onConfirm={become} onClose={() => setOpened(null)} />}
    </Screen>
  )
}

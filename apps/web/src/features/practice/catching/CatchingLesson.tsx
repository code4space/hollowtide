import { useEffect, useRef, useState } from 'react'
import type { PracticeResult, Touch } from '@hollowtide/contracts'
import { useFinishPracticeMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { personOf } from '../../../lib/art'
import { Familiar } from '../../../life/Familiar'
import { Button } from '../../../ui/Button'
import { Screen } from '../../../ui/Screen'
import { ErrorAlert } from '../../../ui/states'
import { ApproachStage } from '../../gacha/approach/ApproachStage'
import { learn } from '../../gacha/show/memory'
import { useHush } from '../../guide/hush'
import { LessonEnd } from '../end/LessonEnd'
import { wholeApproach } from './rings'
import './catching.css'

const GUEST = { name: 'Mopewing', form: 'mopewing', nature: 'shy', elements: ['gloom'] } as const
const KNOWN = ['touch', 'hold', 'whole'] as const

const countOf = (verdicts: readonly Touch[], wanted: Touch) => verdicts.filter((verdict) => verdict === wanted).length
function sayingFor(verdicts: readonly Touch[]) {
  if (verdicts.includes('startled')) return 'You gave it a start with the thorny one, and it stayed all the same. Hands off those, and you are ready.'
  if (countOf(verdicts, 'missed') > 1) return 'Some went by. That happens to all of us. Go round again, or go out and try, it is kinder than you think.'
  return countOf(verdicts, 'perfect') > 2 ? 'Would you look at that. It is not even hiding any more.' : 'That will do nicely. Good hands, and patience.'
}

export function CatchingLesson() {
  const [finish, { error, isLoading }] = useFinishPracticeMutation()
  const [result, setResult] = useState<PracticeResult | null>(null)
  // A new list is a new approach
  const [rings, setRings] = useState(wholeApproach)
  const [knowsIt, setKnowsIt] = useState(false)
  const [verdicts, setVerdicts] = useState<Touch[] | null>(null)
  const page = useRef<HTMLDivElement>(null)
  useHush(true, 'aside')

  // Enter always leads on
  useEffect(() => {
    if (!verdicts) return
    audio.play('caught')
    page.current?.querySelector<HTMLElement>('[data-focus-first]')?.focus({ preventScroll: true })
  }, [verdicts])

  function begin(fromTheStart: boolean) {
    setResult(null)
    setVerdicts(null)
    setKnowsIt(!fromTheStart)
    setRings(wholeApproach())
  }
  async function end() {
    const { data } = await finish('catching')
    if (!data) return
    KNOWN.forEach(learn)
    setResult(data)
  }

  return (
    <Screen title="Gently Does It" back="/practice" testId="screen-catching-lesson" scene="battle/drybell" track="cove">
      {result ? <LessonEnd lesson="catching" balances={result.balances} onAgain={() => begin(true)} /> : (
        <div ref={page} className="catching" data-over={verdicts !== null}>
          <div className="catching-field">
            {verdicts
              ? <div className="catching-guest"><Familiar form={GUEST.form} nature={GUEST.nature} seed="approach" react={{ kind: 'loved', key: 'over' }} /></div>
              : (
                  <ApproachStage
                    rings={rings} sprite={GUEST.form} name={GUEST.name} nature={GUEST.nature} elements={GUEST.elements}
                    hint="Now all of it, at the speed of the shore." drill={knowsIt ? null : 'whole'}
                    onDrilled={() => setKnowsIt(true)} onDone={(_touches, judged) => setVerdicts(judged)}
                  />
                )}
          </div>
          {verdicts ? (
            <section className="pixel panel catching-slip" data-testid="catching-over">
              <h2 className="catching-answer">{GUEST.name} stays</h2>
              <p className="catching-says" role="status"><img src={personOf('perrin')} alt="" width={48} height={48} draggable={false} /><span><strong>Perrin</strong> {sayingFor(verdicts)}</span></p>
              <ErrorAlert error={error} />
              <div className="catching-ways">
                <Button onClick={() => begin(false)} data-testid="catching-again">Once more, at full speed</Button>
                <Button weight="primary" disabled={isLoading} onClick={() => void end()} data-focus-first data-testid="catching-next">I have got it</Button>
              </div>
            </section>
          ) : knowsIt && (
            <p className="catching-aside">
              <Button weight="quiet" size="small" onClick={() => setVerdicts(rings.map(({ decoy }): Touch => (decoy ? 'ignored' : 'good')))} data-testid="approach-steady">Let my lead do it</Button>
            </p>
          )}
        </div>
      )}
    </Screen>
  )
}

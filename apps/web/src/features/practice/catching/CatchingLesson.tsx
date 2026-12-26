import { useEffect, useMemo, useRef, useState } from 'react'
import type { PracticeResult, Touch } from '@hollowtide/contracts'
import { useFinishPracticeMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { personOf, resourceIcon } from '../../../lib/art'
import { formatChance, RESOURCE_NAMES } from '../../../lib/game'
import { Familiar } from '../../../life/Familiar'
import { Button } from '../../../ui/Button'
import { Screen } from '../../../ui/Screen'
import { ErrorAlert } from '../../../ui/states'
import { ApproachStage } from '../../gacha/approach/ApproachStage'
import { judgeTouches } from '../../gacha/approach/judge'
import { useHush } from '../../guide/hush'
import { LessonEnd } from '../end/LessonEnd'
import { BAITS, practiceRings, ROUNDS, sumUp, type Bait, type Part } from './rings'
import './catching.css'

const GUEST = { name: 'Mopewing', form: 'mopewing', nature: 'shy', elements: ['gloom'] } as const
type Phase = 'bait' | 'approach' | 'sum' | 'answer'

const SAYS: Record<Phase, readonly [string, string, string]> = {
  bait: [
    'First you put something down for it. Then you hold out a hand. In that order.',
    'It said no, but it has not left. Look closely: it came one step nearer. Try again.',
    'Once more. It is getting lively, and one of the rings will be a false one. You can tell by the thorns. Leave that alone.',
  ],
  approach: ['Touch when the white ring meets the golden one. Not before. Breathe.', 'The same again, a little quicker.', 'Quick, now. And leave the one with the thorns alone.'],
  sum: ['This is all there is to a chance. No magic in it.', 'See the last line? That is what the first no was worth.', 'Two refusals, and now it nearly knows you.'],
  answer: ['No. It happens to everybody. Out there the number decides, here I do.', 'No again. But it is sitting on your bait now, and that is nearly a yes.', 'And there it is. In a rehearsal the third time is always a yes. Out there, be patient.'],
}
const HINTS = ['Two ticks, then touch.', 'Two ticks, then touch.', 'A ring with thorns is a prank.'] as const
const REASONS: Record<Part['id'], string> = { base: 'This kind', bait: 'Your bait', approach: 'Your touch', trust: 'Trust' }
const VERDICTS: Record<Touch, string> = { perfect: 'Perfect', good: 'Good', missed: 'Missed', startled: 'False one', ignored: 'Left alone' }
const BAIT_TEXT: Record<Bait, string> = { reed: 'Everyday bait', shell: 'Works better, and the glow is wider', pearl: 'Best of the three, and a miss still counts for half' }

function BaitRow({ refusals, onChoose }: { refusals: number; onChoose: (bait: Bait) => void }) {
  return (
    <div className="bait-row" role="group" aria-label="Your bait">
      {BAITS.map((bait) => {
        const rings = practiceRings(0, bait)
        const [least, best] = [sumUp(bait, judgeTouches(rings, []), refusals), sumUp(bait, rings.map((): Touch => 'perfect'), refusals)]
        return (
          <button key={bait} type="button" className="slot catching-bait" onClick={() => onChoose(bait)} data-focus-first={bait === 'reed' || undefined} data-testid={`bait-${bait}`}>
            <img src={resourceIcon(bait)} alt="" width={48} height={48} />
            <strong>{RESOURCE_NAMES[bait]}</strong>
            <span>{BAIT_TEXT[bait]}</span>
            <span className="num">{formatChance(least.chance)} to {formatChance(best.chance)}</span>
          </button>
        )
      })}
    </div>
  )
}

function Reckoning({ bait, verdicts, refusals }: { bait: Bait; verdicts: Touch[]; refusals: number }) {
  const { parts, chance } = sumUp(bait, verdicts, refusals)
  return (
    <div className="reckoning" data-testid="reckoning">
      <ul className="reckoning-touches" aria-label="Your touches">{verdicts.map((verdict, index) => <li key={index} data-verdict={verdict}>{VERDICTS[verdict]}</li>)}</ul>
      <dl>
        {parts.map(({ id, factor }, index) => (
          <div key={id} style={{ '--i': index } as React.CSSProperties} data-idle={id !== 'base' && factor === 1}>
            <dt>{REASONS[id]}</dt>
            <dd className="num">{id === 'base' ? '30%' : `\u00d7 ${Number(factor.toFixed(2))}`}</dd>
          </div>
        ))}
        <div className="reckoning-sum" style={{ '--i': parts.length } as React.CSSProperties}>
          <dt>So it says yes in</dt>
          <dd className="num">{formatChance(chance)}</dd>
        </div>
      </dl>
    </div>
  )
}

export function CatchingLesson() {
  const [finish, { error, isLoading }] = useFinishPracticeMutation()
  const [result, setResult] = useState<PracticeResult | null>(null)
  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState<Phase>('bait')
  const [bait, setBait] = useState<Bait>('reed')
  const [verdicts, setVerdicts] = useState<Touch[]>([])
  useHush(true, 'aside')
  const page = useRef<HTMLDivElement>(null)
  const rings = useMemo(() => practiceRings(round, bait), [round, bait])
  const joins = round === ROUNDS.length - 1

  // Enter always leads on
  useEffect(() => {
    page.current?.querySelector<HTMLElement>('[data-focus-first]')?.focus({ preventScroll: true })
  }, [phase, round])
  useEffect(() => {
    if (phase === 'answer') audio.play(joins ? 'caught' : 'miss')
  }, [phase, joins])

  function lay(chosen: Bait) {
    audio.play('baitDown')
    setBait(chosen)
    setPhase('approach')
  }
  function reckon(judged: Touch[]) {
    setVerdicts(judged)
    setPhase('sum')
  }
  async function goOn() {
    if (!joins) {
      setRound(round + 1)
      return setPhase('bait')
    }
    const { data } = await finish('catching')
    if (data) setResult(data)
  }
  function again() {
    setResult(null)
    setRound(0)
    setPhase('bait')
  }

  return (
    <Screen title="Gently Does It" back="/practice" testId="screen-catching-lesson" scene="battle/drybell" track="cove">
      {result ? <LessonEnd lesson="catching" balances={result.balances} onAgain={again} /> : (
        <div ref={page} className="catching" data-phase={phase}>
          <p className="banner catching-ribbon">Attempt {round + 1} of {ROUNDS.length}, for practice</p>
          <div className="catching-field">
            {phase === 'approach'
              ? <ApproachStage key={round} rings={rings} sprite={GUEST.form} name={GUEST.name} nature={GUEST.nature} elements={GUEST.elements} charm={bait} hint={HINTS[round]} drill={round === 0 ? 'touch' : null} onDone={(_touches, judged) => reckon(judged)} />
              : (
                  <div className="catching-guest">
                    <Familiar form={GUEST.form} nature={GUEST.nature} seed="approach" react={phase === 'answer' ? { kind: joins ? 'loved' : 'shy', key: round } : null} />
                  </div>
                )}
          </div>
          <section className="pixel panel catching-slip">
            <p className="catching-says" role="status"><img src={personOf('perrin')} alt="" width={48} height={48} draggable={false} /><span><strong>Perrin</strong> {SAYS[phase][round]}</span></p>
            {phase === 'bait' && <BaitRow refusals={round} onChoose={lay} />}
            {phase === 'approach' && (
              <p className="catching-aside">
                <Button weight="quiet" size="small" onClick={() => reckon(rings.map(({ decoy }): Touch => (decoy ? 'ignored' : 'good')))} data-testid="approach-steady">Let my lead do it</Button>
              </p>
            )}
            {phase === 'sum' && (
              <>
                <Reckoning bait={bait} verdicts={verdicts} refusals={round} />
                <Button weight="primary" onClick={() => setPhase('answer')} data-focus-first data-testid="catching-ask">Hold out your hand</Button>
              </>
            )}
            {phase === 'answer' && (
              <>
                <h2 className="catching-answer" data-yes={joins}>{joins ? `${GUEST.name} stays` : `${GUEST.name} shakes its head`}</h2>
                <Button weight="primary" disabled={isLoading} onClick={() => void goOn()} data-focus-first data-testid="catching-next">{joins ? 'Well done, both of you' : 'Try again'}</Button>
              </>
            )}
            <ErrorAlert error={error} />
          </section>
        </div>
      )}
    </Screen>
  )
}

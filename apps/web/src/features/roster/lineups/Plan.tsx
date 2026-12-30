import type { ReactNode } from 'react'
import type { LineupView, UpgradeView } from '@hollowtide/contracts'
import { useArrival } from '../../../input'
import { strategyIcon, uiIcon } from '../../../lib/art'
import { useMediaQuery } from '../../../lib/useMediaQuery'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { Equip } from './Equip'
import { Against } from './IdeasBoard'
import { Links } from './Links'
import { Shape } from './Shape'
import { Upgrades } from './Upgrades'
import { nameOf, useComers } from './useComers'
import './plan.css'

const ROOMY = '(min-width: 900px)'

interface FoldProps { title: string; teaser?: string; open?: boolean; area: string; children: ReactNode }

// Everything at once where there is room, one after another on a phone
function Fold({ title, teaser, open = false, area, children }: FoldProps) {
  const roomy = useMediaQuery(ROOMY)
  if (roomy) return <section className="plan-part" data-area={area}><h3>{title}</h3>{children}</section>
  return (
    <details className="plan-part" data-area={area} open={open}>
      <summary><h3>{title}</h3>{teaser && <span>{teaser}</span>}<Icon src={uiIcon('chevronDown')} size={16} /></summary>
      <div>{children}</div>
    </details>
  )
}

const MARKS = { good: 'check', fears: 'skull', beaten: 'target' } as const
const Points = ({ kind, title, points }: { kind: keyof typeof MARKS; title: string; points: string[] }) => points.length > 0 && (
  <div className="plan-points" data-kind={kind}>
    <h4>{title}</h4>
    <ul>{points.map((point) => <li key={point}><Icon src={uiIcon(MARKS[kind])} size={16} /><span>{point}</span></li>)}</ul>
  </div>
)

const counted = (count: number, one: string, more: string) => (count === 1 ? `One ${one}` : `${count} ${more}`)

interface Props {
  lineup: LineupView
  isYours: boolean
  onBack: () => void
  onTake: (ids: string[], note: string) => void
  onTry: () => void
  onCompare: () => void
  onKeep: () => void
}

export function Plan({ lineup, isYours, onBack, onTake, onTry, onCompare, onKeep }: Props) {
  const { strategy, name, idea, plan, members, strengths, weaknesses, counters, axes, commands, against, upgrades, lacks } = lineup
  const ids = members.map(({ creatureId }) => creatureId)
  const title = useArrival<HTMLHeadingElement>()
  const { members: crew, comers, missing } = useComers(ids)
  const [now, later] = [upgrades.filter(({ when }) => when === 'now').length, upgrades.filter(({ when }) => when === 'grow').length]
  const swap = ({ place, joins }: UpgradeView) => onTake(ids.map((id, at) => (at === place ? joins.id : id)), `${name}, with ${joins.species.name}.`)
  return (
    <article className="plan" data-testid="plan">
      <header className="plan-head">
        <Button size="small" tone="dark" icon={uiIcon('chevronLeft')} onClick={onBack} data-testid="ideas-back">All ideas</Button>
        <Icon src={strategyIcon(strategy)} size={48} />
        <div><h2 ref={title} tabIndex={-1}>{name}</h2><p>{idea}</p></div>
        {against && <Against against={against} />}
      </header>
      <div className="plan-parts">
        <Fold title="Who does what" open area="crew">
          <Links lineup={lineup} crew={crew} />
          <ul className="plan-whys">{members.map(({ creatureId, why }) => <li key={creatureId}><b>{nameOf(crew, creatureId)}</b> {why}</li>)}</ul>
        </Fold>
        <Fold title="How to play it" open area="play"><ol className="plan-steps">{plan.map((step) => <li key={step}>{step}</li>)}</ol></Fold>
        <Fold title="Its shape" teaser={strengths[0]} area="shape">
          <Shape axes={axes} label={`Shape of ${name}`} />
          <Points kind="good" title="Good at" points={strengths} />
          <Points kind="fears" title="Fears" points={weaknesses} />
        </Fold>
        <Fold title="Who beats it" teaser={counters.length ? counted(counters.length, 'thing to mind', 'things to mind') : undefined} area="beaten">
          {counters.length ? <Points kind="beaten" title="And what to swap then" points={counters} /> : <p>Nobody in particular.</p>}
        </Fold>
        {commands.length > 0 && <Fold title="Commands that suit it" teaser={commands.map((command) => command.name).join(', ')} area="orders"><Equip commands={commands} /></Fold>}
        {(upgrades.length > 0 || lacks) && (
          <Fold title="Make it better" teaser={[now && `${now} ready now`, later && `${later} with some care`].filter(Boolean).join(', ') || undefined} area="better">
            <Upgrades upgrades={upgrades} onSwap={swap} />
            {lacks && <p className="plan-lacks"><Icon src={uiIcon('magnifier')} size={16} /><span><b>Your crew lacks:</b> {lacks}</span></p>}
          </Fold>
        )}
      </div>
      <footer className="plan-foot">
        {missing && <p role="note"><Icon src={uiIcon('lock')} size={16} />{missing}</p>}
        <Button weight="primary" disabled={comers.length < ids.length} onClick={() => onTake(ids, `${name}. ${plan[0] ?? idea}`)} data-focus-first data-testid="take-lineup">{isYours ? 'Stay with this team' : 'Take this team'}</Button>
        <Button icon={uiIcon('coinflip')} onClick={onTry} data-testid="try-lineup">Try it out</Button>
        <Button tone="dark" onClick={onCompare} data-testid="compare-lineup">Compare</Button>
        <Button tone="dark" icon={uiIcon('bookmark')} onClick={onKeep} data-testid="keep-lineup">Keep</Button>
      </footer>
    </article>
  )
}

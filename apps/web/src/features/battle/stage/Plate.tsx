import type { BattleView, ForecastView, ThreatView, UnitView } from '@hollowtide/contracts'
import { conditionIcon, elementIcon } from '../../../lib/art'
import { chainHint } from '../chainHint'
import { AimedBy } from './AimedBy'
import { GuardPips } from './GuardPips'
import { HabitBadge } from './HabitBadge'
import { HpBar } from './HpBar'
import { isLow } from './low'
import { Intent } from './Intent'
import { threatTo } from './intentTargets'
import type { Placement } from './layout'
import { Marks } from './Marks'

interface Props {
  battle: BattleView
  unit: UnitView
  place: Placement
  fieldHeight: number
  preview?: ForecastView
  // What foes would do if the chosen card were played
  shelter?: ThreatView
  aimed: boolean
  looked: boolean
  // Signs hold only while nobody moves
  playing: boolean
  onClick: () => void
}

const EFFECT_WORDS = { weak: 'Weak', resist: 'Resists', normal: null } as const

// Narrow plates hold two words, and no weak spots
const NARROW = 150

function Outlook({ unit, preview, width }: { unit: UnitView; preview: ForecastView; width: number }) {
  const effect = EFFECT_WORDS[preview.effect]
  const chain = preview.action === 'attack' ? null : chainHint(unit)
  const news = [
    preview.fells ? <b key="end" data-kind="fells">Fells</b> : preview.holds ? <b key="end" data-kind="holds">Stays up</b> : preview.breaks && <b key="end" data-kind="breaks">Breaks</b>,
    preview.reaction && <b key="reaction" data-kind="reaction">{preview.reaction.name}</b>,
    effect && <b key="effect" data-kind={preview.effect} data-guide={preview.effect}>{effect}</b>,
    chain && <b key="chain" data-kind="chain"><img src={conditionIcon('linked')} alt="Chain" width={16} height={16} />{chain.more}</b>,
  ].filter(Boolean)
  return <p className="outlook">{width < NARROW ? news.slice(0, 2) : news}</p>
}

// As many states as fit beside the elements
function marksIn(width: number, unit: UnitView) {
  const icon = width >= 300 ? 34 : 18
  const weak = unit.side === 1 && width >= NARROW ? 40 + unit.weakTo.length * icon : 0
  return Math.max(2, Math.min(5, Math.floor((width - 14 - unit.elements.length * icon - weak) / (icon + 11))))
}

export function Plate({ battle, unit, place, fieldHeight, preview, shelter, aimed, looked, playing, onClick }: Props) {
  const enemy = unit.side === 1
  const { body, plate, scale } = place
  const fallen = unit.hp <= 0
  const position = enemy ? { bottom: fieldHeight - body.y + 2 * scale } : { top: body.y + body.h + 3 * scale }
  const threat = threatTo(battle, unit)
  const loss = preview ? Math.max(0, preview.damage - unit.barrier) : 0
  return (
    <div className="plate" data-side={unit.side} data-aimed={aimed} data-looked={looked} data-forecast={Boolean(preview)} data-low={!enemy && !fallen && isLow(unit) || undefined} style={{ ...position, left: plate.x, width: plate.w }} onClick={onClick}>
      {enemy && !fallen && <Intent battle={battle} unit={unit} />}
      <div className="plate-body">
        <p className="plate-name">
          <span className="plate-title">{unit.name}</span>
          <span className="plate-level"><i>Lv.</i>{unit.level}</span>
        </p>
        <HpBar unit={unit} preview={preview} threat={playing ? 0 : threat?.damage} sheltered={playing ? undefined : shelter?.damage} />
        <p className="plate-vitals">
          <span className="plate-numbers">
            {preview || unit.barrier > 0 ? <span>{unit.hp}<span className="plate-max">/{unit.maxHp}</span></span> : <span>{`${unit.hp}/${unit.maxHp}`}</span>}
            {preview ? <span className="plate-loss" data-held={loss === 0}> {loss ? `-${loss}` : 'holds'}</span> : unit.barrier > 0 && <span className="barrier-num"> +{unit.barrier}</span>}
          </span>
          <GuardPips unit={unit} breaks={Boolean(preview?.breaks)} />
        </p>
        {preview ? <Outlook unit={unit} preview={preview} width={plate.w} /> : (
          <p className="plate-tags">
            <span className="plate-elements">
              {unit.elements.map((element) => <img key={element} src={elementIcon(element)} alt={element} title={element} width={16} height={16} />)}
            </span>
            {fallen ? <span className="fainted-note">fainted</span> : <Marks unit={unit} limit={marksIn(plate.w, unit)} />}
            {enemy && !fallen && plate.w >= NARROW && unit.weakTo.length > 0 && (
              <span className="plate-weak" title={`Weak to ${unit.weakTo.join(', ')}`}>
                <small>Weak</small>
                {unit.weakTo.map((element) => <img key={element} src={elementIcon(element)} alt={element} width={16} height={16} />)}
              </span>
            )}
          </p>
        )}
        {threat && <AimedBy unit={unit} threat={threat} shelter={shelter} />}
        <HabitBadge unit={unit} />
      </div>
    </div>
  )
}

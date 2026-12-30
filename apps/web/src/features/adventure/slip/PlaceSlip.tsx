import { useState } from 'react'
import type { AdventureStep, ExpeditionView, IslandNodeView } from '@hollowtide/contracts'
import { uiIcon, weatherIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { RewardList } from '../../../ui/RewardList'
import { TypeList } from '../../../ui/TypeBadge'
import { HabitList } from '../../battle/habits/HabitList'
import { BattleFirst } from '../../battle/ResumeBattle'
import { Token } from '../map/Token'
import { actionFor, KIND_NAMES, stateOf, warningFor } from '../nodes'
import { Reader } from '../story/Reader'
import { StoryScene } from '../story/StoryScene'
import { Choices } from './Choices'

interface Props {
  islandId: string
  node: IslandNodeView
  expedition: ExpeditionView | null
  result: AdventureStep['result']
  busy: boolean
  fighting: boolean
  onMove: (nodeId: string) => void
  onChoose: (choiceId: string) => void
}

const kindLine = ({ kind, level, cleared, heat }: IslandNodeView) =>
  [KIND_NAMES[kind], level !== null && `level ${level}`, cleared && 'cleared', heat && `heat ${heat > 0 ? '+' : ''}${heat}`].filter(Boolean).join(', ')

function Foes({ node }: { node: IslandNodeView }) {
  if (!node.foes) return null
  return (
    <>
      <div className="row">
        <span>{node.kind === 'battle' ? `Up to ${node.foes.count}` : node.foes.count} enemies:</span>
        {node.foes.elements.length > 0 ? <TypeList elements={node.foes.elements} /> : <span>washed up from anywhere</span>}
      </div>
      <HabitList quirks={node.foes.quirks} />
    </>
  )
}

function Sky({ weather }: Pick<IslandNodeView, 'weather'>) {
  if (!weather) return null
  return (
    <div className="place-sky" data-testid="place-weather">
      <Icon src={weatherIcon(weather.id)} size={48} />
      <div>
        <p><strong>{weather.name}</strong>{weather.description}</p>
        <TypeList elements={weather.elements} />
      </div>
    </div>
  )
}

export function PlaceSlip({ islandId, node, expedition, result, busy, fighting, onMove, onChoose }: Props) {
  const [watching, setWatching] = useState(false)
  const here = expedition?.nodeId === node.id
  const shut = expedition?.blocked.find(({ nodeId }) => nodeId === node.id)
  const open = !shut && (expedition?.moves.includes(node.id) ?? false)
  const warning = open ? warningFor(node, expedition!.team) : null
  const told = here && result

  return (
    <section className="pixel panel place-slip" aria-label={node.name} data-testid="node-panel">
      <header className="slip-head">
        <Token kind={node.kind} state={stateOf(node, expedition)} />
        <div>
          <h2>{node.name}</h2>
          <p className="muted">{kindLine(node)}</p>
        </div>
      </header>
      {told && (
        <div className="stack slip-result" role="status" data-testid="node-result">
          <p>{result.text}</p>
          <RewardList balances={result.balances} />
        </div>
      )}
      {!told && !node.cleared && <Reader lines={node.story} />}
      {here && expedition.choices.length > 0 && <Choices expedition={expedition} busy={busy} onChoose={onChoose} />}
      {shut && <p className="shut-way" data-testid="blocked-reason">{shut.reason}</p>}
      <Sky weather={node.weather} />
      <Foes node={node} />
      {node.bossRule && (
        <p className="boss-rule"><strong>{node.bossRule.name}</strong> {node.bossRule.text}</p>
      )}
      {node.firstReward && (
        <div className="stack">
          <h3>First clear</h3>
          <RewardList balances={node.firstReward} />
        </div>
      )}
      {!told && node.cleared && node.story.length > 0 && (
        <Button weight="quiet" icon={uiIcon('refresh')} onClick={() => setWatching(true)} data-testid="story-open">Read the story again</Button>
      )}
      {here && !expedition.choices.length && expedition.moves.length > 0 && <p className="slip-onward">Choose your next place on the map.</p>}
      {expedition && !here && !open && !shut && <p className="muted">You cannot reach this place from here.</p>}
      {here && expedition.inBattle && <BattleFirst className="go" />}
      {open && (
        <footer className="slip-foot">
          {warning && <p className="alert" data-testid="risky">{warning}</p>}
          {fighting && node.level !== null && !busy ? <BattleFirst className="go" /> : (
            <Button weight="primary" size="big" className="go" hint="g" data-focus-first disabled={busy} onClick={() => onMove(node.id)} data-testid="node-go">
              {busy ? 'Travelling...' : actionFor(node)}
            </Button>
          )}
        </footer>
      )}
      {watching && <StoryScene title={node.name} islandId={islandId} lines={node.story} onClose={() => setWatching(false)} />}
    </section>
  )
}

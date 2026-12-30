import { useState } from 'react'
import type { Balances, CreatureView } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { resourceIcon, treasureIcon } from '../../../lib/art'
import { RESOURCE_NAMES } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { Modal } from '../../../ui/Modal'
import { isComparable, pricesOf } from './compare'
import { GiftCompare } from './GiftCompare'
import { Portrait } from './Portrait'
import { StatCompare } from './StatCompare'
import { StirringMark } from './StirringMark'
import './choice.css'

interface Props {
  creature: CreatureView
  balances: Balances | undefined
  first: number
  onConfirm: (speciesId: number) => void
  onClose: () => void
}

export function Choice({ creature, balances, first, onConfirm, onClose }: Props) {
  const [chosen, setChosen] = useState(first)
  const paths = creature.evolutions.filter(isComparable)
  const path = paths.find(({ speciesId }) => speciesId === chosen)
  if (!path) return null
  const { species: next, ready } = path
  const prices = pricesOf(path, balances)

  function choose(speciesId: number) {
    if (speciesId === chosen) return
    audio.play('select')
    setChosen(speciesId)
  }

  return (
    <Modal title={paths.length > 1 ? 'Which way?' : `${creature.species.name} could become ${next.name}`} onClose={onClose} width="wide" testId="evolve-choice">
      <div className="evo-choice" data-paths={paths.length}>
        <StatCompare
          before={creature.stats}
          now={<span className="evo-choice-face"><Portrait species={creature.species} id={creature.species.id} /><strong>{creature.species.name}</strong></span>}
          paths={paths}
          chosen={chosen}
          renderFace={({ speciesId, species, ready: able }) => {
            const face = (
              <>
                <Portrait species={species} id={speciesId} />
                <strong>{species.name}</strong>
                {able && <StirringMark state="ready" />}
              </>
            )
            return paths.length > 1
              ? <button type="button" className="evo-choice-face" aria-pressed={speciesId === chosen} onClick={() => choose(speciesId)} data-focus-first={speciesId === first || undefined} data-testid={`choose-${speciesId}`}>{face}</button>
              : <span className="evo-choice-face">{face}</span>
          }}
        />
        <GiftCompare creature={creature} path={path} />
      </div>
      <footer className="evo-choice-foot">
        <div>
          <p className="evo-choice-price">
            <strong>It takes</strong>
            {prices.length === 0 && 'nothing from your bag'}
            {prices.map(({ resource, amount, left }) => (
              <span key={resource}>
                <Icon src={resource === 'echoes' ? treasureIcon('echoes') : resourceIcon(resource)} /> {amount} {resource === 'echoes' ? 'echoes' : RESOURCE_NAMES[resource]}
                {left !== null && ready && <small> ({left} left)</small>}
              </span>
            ))}
          </p>
          <p className="evo-choice-warning">{ready ? `This cannot be undone. Once it is ${next.name}, it stays ${next.name}.` : 'It is not ready for this yet.'}</p>
        </div>
        <div className="evo-choice-buttons">
          <Button onClick={onClose} data-focus-first={paths.length === 1 || undefined} data-testid="evolve-cancel">Not yet</Button>
          {ready && <Button weight="primary" onClick={() => onConfirm(chosen)} data-testid="evolve-confirm">Become {next.name}</Button>}
        </div>
      </footer>
    </Modal>
  )
}

import type { BondStep, CreatureView, Look } from '@hollowtide/contracts'
import { ErrorAlert } from '../../ui/states'
import { Switch } from '../../ui/Switch'
import { useLook } from './useLook'

const WORN: (keyof Look)[] = ['accessory', 'voice', 'skin']

export function Wardrobe({ creature, ladder }: { creature: CreatureView; ladder: readonly BondStep[] }) {
  const { look } = creature.bond
  const { wear, error } = useLook(creature.id, look)
  const gifts = ladder.flatMap(({ reached, gifts: brings }) => (reached ? brings : []))
  return (
    <div className="bond-wardrobe" data-testid="bond-wardrobe">
      {WORN.map((part) => {
        const gift = gifts.find(({ kind }) => kind === part)
        return gift && <Switch key={part} label={gift.name} note={gift.text} checked={look[part]} onChange={(on) => wear({ [part]: on })} testId={`look-${part}`} />
      })}
      <ErrorAlert error={error} />
    </div>
  )
}

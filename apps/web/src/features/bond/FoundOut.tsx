import type { Tastes } from '@hollowtide/contracts'
import { careIcon, featureIcon, resourceIcon } from '../../lib/art'
import { Icon } from '../../ui/Icon'
import { TASTE_NAMES, tasteText, type Taste } from './words'

const TIPS: Record<Taste, string> = {
  food: 'Offer it something else each day, or wait until it is Curious.',
  gift: 'Try another present. It will not hide what it thinks.',
  loves: 'Do everything with it once. One thing will be different.',
  dislikes: 'Do everything with it once. It will let you know.',
  home: 'Take it along on expeditions. One shore will make it stop.',
}

function iconOf({ food, gift, loves, dislikes }: Tastes, taste: Taste) {
  if (taste === 'food') return food && resourceIcon(food)
  if (taste === 'gift') return gift && resourceIcon(gift)
  if (taste === 'home') return featureIcon('harbour')
  const act = taste === 'loves' ? loves : dislikes
  return act && careIcon(act)
}

export function FoundOut({ tastes, wishing }: { tastes: Tastes; wishing: boolean }) {
  // Presents come with the wishes
  const kinds = (Object.keys(TIPS) as Taste[]).filter((taste) => wishing || taste !== 'gift')
  return (
    <dl className="bond-tastes" data-testid="bond-tastes">
      {kinds.map((taste) => {
        const known = tasteText(tastes, taste)
        const icon = known && iconOf(tastes, taste)
        return (
          <div key={taste} data-known={known !== null}>
            {icon ? <Icon src={icon} size={48} /> : <span className="bond-riddle" aria-hidden>?</span>}
            <dt>{TASTE_NAMES[taste]}</dt>
            <dd>{known ? <b>{known.charAt(0).toUpperCase() + known.slice(1)}</b> : <><span className="sr-only">Not known yet. </span>{TIPS[taste]}</>}</dd>
          </div>
        )
      })}
    </dl>
  )
}

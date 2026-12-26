import type { FlagId, FlagView } from '@hollowtide/contracts'
import './flag.css'

const flagArt = (id: FlagId, gilded: boolean) => `/deep/flag/${id}${gilded ? '-gilded' : ''}.png`

interface Props {
  flag: FlagView | null | undefined
  // Drawn at twice its size
  large?: boolean
  // The name stands beside it already
  silent?: boolean
}

// Whom a captain has put to sleep, on a little cloth in the wind
export function Flag({ flag, large = false, silent = false }: Props) {
  if (!flag) return null
  const { id, name, gilded } = flag
  const words = `Flies ${name}${gilded ? ', with gold thread' : ''}`
  return (
    <span className="flag" data-large={large} title={silent ? undefined : name} {...(silent ? { 'aria-hidden': true } : { role: 'img', 'aria-label': words })} data-testid={`flag-${id}`}>
      <i style={{ backgroundImage: `url(${flagArt(id, gilded)})` }} />
    </span>
  )
}

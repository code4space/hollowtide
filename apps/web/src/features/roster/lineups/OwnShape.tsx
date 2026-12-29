import { useCrew } from '../crew/crewContext'
import { Shape } from './Shape'
import './ownShape.css'

// Reads along while the player tries things out
export function OwnShape() {
  const { shape: { axes, before, shift }, scouting: { stale } } = useCrew()
  if (!axes) return null
  return (
    <section className="own-shape" aria-label="Shape of your team" aria-busy={stale} data-testid="own-shape">
      <h3>Its shape <small>beside the best your crew could do</small></h3>
      <Shape axes={axes} before={before} label="Your team" />
      <p aria-live="polite">{shift ?? 'Change somebody, and see what it does.'}</p>
    </section>
  )
}

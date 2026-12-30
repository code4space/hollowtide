import type { ChancePart, Charm, EncounterView, OddsResponse } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { resourceIcon } from '../../../lib/art'
import { CHARMS, formatChance, RESOURCE_NAMES } from '../../../lib/game'
import { Icon } from '../../../ui/Icon'
import { Modal } from '../../../ui/Modal'

const SHORT: Record<ChancePart['id'], string> = { base: 'kind', trust: 'trust', standing: 'friends', company: 'company', kin: 'family', newcomer: 'newcomer' }
const factorOf = (factor: number) => `x${Number(factor.toFixed(2))}`

type Guest = Pick<EncounterView, 'base' | 'parts'>

// 12% kind, x1.5 trust, x1.1 company: all of it in one glance
export function Recipe({ guest: { base, parts }, onOpen }: { guest: Guest; onOpen: () => void }) {
  const told = parts.map(({ id, factor }) => ({ id, value: id === 'base' ? formatChance(base) : id === 'newcomer' ? '' : factorOf(factor) }))
  return (
    <button type="button" className="recipe" onClick={() => { audio.play('open'); onOpen() }} aria-label={`What the chance is made of: ${told.map(({ id, value }) => `${SHORT[id]} ${value}`).join(', ')}. Show all of it`} aria-keyshortcuts="i" data-testid="recipe">
      {told.map(({ id, value }) => <span key={id} data-part={id}>{value && <strong>{value}</strong>} {SHORT[id]}{id === 'newcomer' && "'s luck"}</span>)}
      <span className="recipe-more" aria-hidden>?</span>
    </button>
  )
}

interface Props { guest: EncounterView; odds: OddsResponse | undefined; onClose: () => void }

// The whole sum, line by line
export function RecipeSheet({ guest: { species: { name }, base, parts, chances }, odds, onClose }: Props) {
  const range = (charm: Charm) => (chances[charm].least === chances[charm].best ? formatChance(chances[charm].best) : `${formatChance(chances[charm].least)} to ${formatChance(chances[charm].best)}`)
  return (
    <Modal title={`Will ${name} stay?`} onClose={onClose} testId="recipe-sheet">
      <p>Everything below is multiplied. Your approach decides where in the range you land.</p>
      <table className="table recipe-table">
        <tbody>
          {parts.map(({ id, name: words, factor }) => (
            <tr key={id}><th scope="row">{words}</th><td>{id === 'base' ? formatChance(base) : id === 'newcomer' ? '' : factorOf(factor)}</td></tr>
          ))}
          {odds && <tr><th scope="row">Your approach, from every ring missed to every ring perfect</th><td>{factorOf(odds.approach.least)} to {factorOf(odds.approach.best)}</td></tr>}
        </tbody>
      </table>
      <table className="table recipe-table">
        <thead><tr><th scope="col">Bait</th><th scope="col">Effect</th><th scope="col">Chance</th></tr></thead>
        <tbody>
          {CHARMS.map((charm) => (
            <tr key={charm}><th scope="row"><Icon src={resourceIcon(charm)} /> {RESOURCE_NAMES[charm]}</th><td>{odds?.charms[charm].text}</td><td>{range(charm)}</td></tr>
          ))}
        </tbody>
      </table>
      {odds && <p>Never more than {odds.cap}%, except with a Moon Charm. No bait ever makes a guest leave sooner.</p>}
    </Modal>
  )
}

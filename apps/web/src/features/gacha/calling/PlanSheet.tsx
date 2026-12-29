import { useState } from 'react'
import type { CallPlan, Charm, GachaState, OddsResponse, Tier } from '@hollowtide/contracts'
import { iconOf, placeIcon, resourceIcon, stanceIcon, uiIcon } from '../../../lib/art'
import { CHARMS, RESOURCE_NAMES } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { Icon } from '../../../ui/Icon'
import { Modal } from '../../../ui/Modal'
import { SegmentedControl } from '../../../ui/SegmentedControl'
import { Slider } from '../../../ui/Slider'
import { RARITY_NAMES } from '../../roster/rarity'
import { shortName } from '../travel/charted'
import { useAlmanacEntries } from '../useAlmanacEntries'
import { costOf, hindrance, hopesAt, loadDraft, MOST_BAIT, MOST_OFFERS, MOST_SEARCHES, STOP_TIERS, type Draft, type Limits } from './plan'

const NEVER = 'never'
const counted = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

function BaitOrder({ bait, state: { balances }, onChange }: { bait: readonly Charm[]; state: GachaState; onChange: (bait: Charm[]) => void }) {
  const turn = (charm: Charm) => onChange(bait.includes(charm) ? bait.filter((one) => one !== charm) : [...bait, charm])
  return (
    <fieldset className="mate-plan-bait">
      <legend>Bait, in the order you touch them</legend>
      <div className="mate-plan-baits">
        {CHARMS.map((charm) => {
          const place = bait.indexOf(charm) + 1
          return (
            <button key={charm} type="button" className="slot mate-plan-charm" aria-pressed={place > 0} onClick={() => turn(charm)} aria-label={`${RESOURCE_NAMES[charm]}, you have ${balances[charm]}${place ? `, number ${place}` : ', not used'}`} data-testid={`plan-bait-${charm}`}>
              {place > 0 && <b className="mate-plan-order" aria-hidden>{place}</b>}
              <Icon src={resourceIcon(charm)} size={32} />
              <span className="num">{balances[charm]}</span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

interface Props { state: GachaState; odds: OddsResponse | undefined; onStart: (draft: Draft) => void; onClose: () => void }

// What the first mate may do alone, and what it can cost at the most
export function PlanSheet({ state, odds, onStart, onClose }: Props) {
  const entries = useAlmanacEntries()
  const [{ plan, limits }, setDraft] = useState(() => loadDraft(state))
  const hopes = hopesAt(entries, plan.place)
  // Somebody hoped for at another hollow does not come here
  const hoped = hopes.find(({ id }) => id === plan.species) ?? null
  const draft: Draft = { plan: { ...plan, species: hoped?.id ?? null }, limits }
  const change = (patch: Partial<CallPlan>) => setDraft((was) => ({ ...was, plan: { ...was.plan, ...patch } }))
  const allow = (patch: Partial<Limits>) => setDraft((was) => ({ ...was, limits: { ...was.limits, ...patch } }))
  const { balances, places } = state
  const cost = costOf(draft, balances)
  const hindered = hindrance(draft, balances)
  const open = places.filter((place) => place.open)
  return (
    <Modal title="Let the first mate call" width="wide" onClose={onClose} testId="plan-sheet">
      <div className="mate-plan">
        <p className="mate-plan-mate">
          <Icon src={stanceIcon('mate')} size={48} />
          <span>I search and offer for you. {odds && <>My touch is <strong>{odds.mate.text.charAt(0).toLowerCase()}{odds.mate.text.slice(1)}</strong>, so for somebody rare your own hands are better.</>}</span>
        </p>
        <p className="mate-plan-always" data-testid="plan-always"><Icon src={uiIcon('check')} /><span>I always stop for a <strong>new kind</strong> and for <strong>somebody grown</strong>.</span></p>

        {open.length > 1 && <SegmentedControl label="Where" options={open.map(({ id, name }) => ({ value: id, label: shortName(name), icon: placeIcon(id), testId: `plan-place-${id}` }))} value={plan.place} onChange={(place) => change({ place })} />}
        <SegmentedControl
          label="Stop for this tier and above" value={String(plan.tier ?? NEVER)} onChange={(tier) => change({ tier: tier === NEVER ? null : (Number(tier) as Tier) })}
          options={[{ value: NEVER, label: 'No', testId: 'plan-tier-never' }, ...STOP_TIERS.map((tier) => ({ value: String(tier), label: String(tier), testId: `plan-tier-${tier}` }))]}
        />
        {plan.tier && <p className="mate-plan-note">{plan.tier < 8 ? `${RARITY_NAMES[plan.tier]} up to ${RARITY_NAMES[8]}` : `Only ${RARITY_NAMES[8]}`}</p>}
        <div className="field mate-plan-hope">
          <label htmlFor="plan-hope">Stop for one you hope for</label>
          <span className="mate-plan-hoped">
            {hoped && <img src={iconOf(hoped.sprite)} alt="" width={48} height={48} />}
            <select id="plan-hope" value={hoped?.id ?? ''} onChange={({ target }) => change({ species: target.value ? Number(target.value) : null })} data-testid="plan-species">
              <option value="">Nobody in particular</option>
              {hopes.map(({ id, name, tier }) => <option key={id} value={id}>{name}, tier {tier}</option>)}
            </select>
          </span>
        </div>

        <SegmentedControl label="Offers to a kind you have" value={String(plan.offers)} onChange={(offers) => change({ offers: Number(offers) as CallPlan['offers'] })}
          options={Array.from({ length: MOST_OFFERS + 1 }, (_, offers) => ({ value: String(offers), label: offers ? String(offers) : 'None', testId: `plan-offers-${offers}` }))}
        />
        {plan.offers === 0 && <p className="mate-plan-note">I only look who comes, and let everybody you have go by.</p>}
        {plan.offers > 0 && <BaitOrder bait={plan.bait} state={state} onChange={(bait) => change({ bait })} />}

        <div className="mate-plan-limit"><b>Most searches</b><Slider label="Most searches" min={1} max={MOST_SEARCHES} step={1} unit="" value={limits.searches} onChange={(searches) => allow({ searches })} testId="plan-searches" /></div>
        {plan.offers > 0 && <div className="mate-plan-limit"><b>Most bait to spend</b><Slider label="Most bait to spend" min={0} max={MOST_BAIT} step={1} unit="" value={limits.bait} onChange={(bait) => allow({ bait })} testId="plan-bait-most" /></div>}
      </div>
      <footer className="mate-plan-foot">
        <p data-testid="plan-cost">{hindered ?? <>This costs at most <strong>{counted(cost.searches, 'search', 'searches')}</strong>{plan.offers > 0 && <> and <strong>{counted(cost.bait, 'charm')}</strong></>}. You can stop it at any time.</>}</p>
        <Button weight="primary" disabled={hindered !== null} onClick={() => onStart(draft)} data-testid="plan-start">Start calling</Button>
      </footer>
    </Modal>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { GachaState } from '@hollowtide/contracts'
import { useShortcuts } from '../../input'
import { CHARMS, RESOURCE_NAMES } from '../../lib/game'
import { ErrorAlert } from '../../ui/states'
import { useHush } from '../guide/hush'
import { CatchNote } from './CatchNote'
import { CharmBelt } from './CharmBelt'
import { LanternRow } from './LanternRow'
import { NameSign } from './NameSign'
import { OddsSheet } from './OddsSheet'
import { Refusal } from './Refusal'
import { SearchButton } from './SearchButton'
import { SkipLayer } from './SkipLayer'
import type { Encounter } from './useEncounter'

// The lanterns must not tell before the guest is seen
function useHeld<T>(value: T, hold: boolean) {
  const [held, setHeld] = useState(value)
  if (!hold && held !== value) setHeld(value)
  return hold ? held : value
}

const NEWS: Partial<Record<Encounter['moment']['phase'], string>> = { searching: 'Something moves in the reeds', stirring: 'Somebody is there', throwing: 'It looks at the charm' }

export function EncounterView({ state, glade }: { state: GachaState; glade: Encounter }) {
  const { moment, guest, busy, secret, search, offer, skip, error } = glade
  const [showOdds, setShowOdds] = useState(false)
  const { balances, encounter } = state
  const pity = useHeld(state.pity, secret)
  const caught = moment.phase === 'result' && moment.result.caught
  useHush(busy)
  const outOfCharms = CHARMS.every((charm) => balances[charm] < 1)

  useShortcuts(Object.fromEntries([
    ...CHARMS.map((charm, i) => [String(i + 1), {
      label: `Offer a ${RESOURCE_NAMES[charm]}`,
      run: () => { if (encounter && !busy && balances[charm] > 0) void offer(encounter, charm) },
    }]),
    ['o', { label: 'Show the odds', run: () => setShowOdds(true) }],
  ]), { active: !busy })

  return (
    <>
      <LanternRow pity={pity} onOdds={() => setShowOdds(true)} />
      {guest && (
        <NameSign key={guest.id} encounter={caught ? { ...guest, failedThrows: 0 } : guest}>
          {moment.phase === 'result' && !caught && <Refusal before={moment.encounter} now={encounter} charm={moment.charm} />}
        </NameSign>
      )}
      <p className="sr-only" role="status">{NEWS[moment.phase] ?? (moment.phase === 'quiet' && guest ? `${guest.species.name} steps out, tier ${guest.species.tier}` : '')}</p>

      <div className="glade-foot">
        <ErrorAlert error={error} />
        {!guest && !secret && (
          <div className="pixel night nobody" data-testid="empty-state">
            <h2>Only rustling grass</h2>
            <p>Spend a draw and see who steps out.</p>
          </div>
        )}
        {outOfCharms && !caught && (
          <p className="pill">
            Out of charms. <Link to="/journal">Goals pay more</Link>
          </p>
        )}
        {balances.draw < 1 && (
          <p className="pill">
            No draws left. <Link to="/journal">Win fights, finish goals</Link>
          </p>
        )}
        <div className="belt" data-caught={caught}>
          {caught
            ? <CatchNote species={moment.encounter.species} result={moment.result} />
            : <CharmBelt encounter={guest} balances={balances} disabled={busy || !encounter} onThrow={(charm) => encounter && void offer(encounter, charm)} />}
          <SearchButton
            draws={balances.draw}
            guest={caught ? null : guest}
            rareTier={pity.rareTier}
            searching={secret}
            disabled={busy}
            onSearch={() => void search()}
          />
        </div>
      </div>

      {busy && <SkipLayer key={secret ? 'search' : 'throw'} onSkip={skip} testId={secret ? 'skip-search' : 'skip-throw'} />}
      {showOdds && <OddsSheet onClose={() => setShowOdds(false)} />}
    </>
  )
}

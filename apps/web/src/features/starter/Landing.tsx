import type { CSSProperties } from 'react'
import type { SpeciesView, Stats } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { useShortcuts } from '../../input'
import { Button } from '../../ui/Button'
import { ErrorAlert } from '../../ui/states'
import type { View } from '../../stage/view'
import { Candidate } from './Candidate'
import { FriendPage } from './FriendPage'
import { frameOf } from './scene/places'

interface Props {
  options: readonly SpeciesView[]
  view: View
  picked: number | null
  onPick: (speciesId: number) => void
  onConfirm: (speciesId: number) => void
  waiting: boolean
  error: unknown
}

const bestOf = (options: readonly SpeciesView[]): Stats => {
  const highest = (stat: keyof Stats) => Math.max(...options.map(({ base }) => base[stat]))
  return { hp: highest('hp'), atk: highest('atk'), def: highest('def'), spd: highest('spd') }
}

const placeOf = ({ aside, ...frame }: ReturnType<typeof frameOf>) => ({ ...frame, '--aside': `${aside}px` }) as CSSProperties

export function Landing({ options, view, picked, onPick, onConfirm, waiting, error }: Props) {
  const chosen = options.find(({ id }) => id === picked)

  function pick(speciesId: number) {
    audio.play('select')
    onPick(speciesId)
  }

  useShortcuts(Object.fromEntries(options.map(({ id, name }, i) => [String(i + 1), { label: `Meet ${name}`, run: () => pick(id) }])))

  return (
    <>
      <ul className="candidates" aria-label="Three young driftkin">
        {options.map((species, i) => (
          <li key={species.id}>
            <Candidate
              species={species}
              picked={picked === species.id}
              hint={String(i + 1)}
              place={placeOf(frameOf(view, i, options.length))}
              onPick={() => pick(species.id)}
            />
          </li>
        ))}
      </ul>
      <div className="pixel starter-foot" aria-live="polite">
        {chosen ? <FriendPage species={chosen} best={bestOf(options)} /> : <p className="starter-ask">Pick one to meet it</p>}
        <ErrorAlert error={error} />
        <Button
          weight="primary"
          size="big"
          disabled={!chosen || waiting}
          onClick={() => chosen && onConfirm(chosen.id)}
          data-testid="starter-confirm"
        >
          {waiting ? 'Please wait...' : chosen ? `Set out with ${chosen.name}` : 'Choose a friend'}
        </Button>
      </div>
    </>
  )
}

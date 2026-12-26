import type { DeepView } from '@hollowtide/contracts'
import { useFlyFlagMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { Flag } from '../../../ui/Flag'
import { ErrorAlert } from '../../../ui/states'

export function FlagLine({ deep: { flags, flag } }: { deep: DeepView }) {
  const flown = flags.find(({ id }) => id === flag)
  return <p className="pinned-flag" role="status">{flown ? <>You fly <strong>{flown.name}</strong>. Everybody sees it beside your name.</> : flags.length ? 'Pick a flag above. Everybody will see it beside your name.' : 'Whoever is settled at its second depth leaves you a flag to fly.'}</p>
}

// One pole for each Sleeper, along the top of the board
export function FlagRack({ deep: { sleepers, flags, flag } }: { deep: DeepView }) {
  const [fly, { error }] = useFlyFlagMutation()

  function choose(id: typeof flag) {
    audio.play(id === flag ? 'teamOut' : 'teamIn')
    void fly({ flag: id === flag ? null : id })
  }

  return (
    <section className="rack" aria-label="Flags">
      <ul>
        {sleepers.map(({ id, name, depths }) => {
          const won = flags.find((one) => one.id === id)
          return (
            <li key={id}>
              {won ? (
                <button type="button" className="rack-pole" aria-pressed={flag === id} title={won.name} onClick={() => choose(id)} data-testid={`fly-${id}`}>
                  <Flag flag={won} large silent />
                  <span className="sr-only">{won.name}{won.gilded ? ', with gold thread' : ''}</span>
                </button>
              ) : (
                <span className="rack-pole" data-empty role="img" aria-label={`Free. ${name} at ${depths[1]?.name ?? 'its second depth'} leaves you one.`} title={`${name}, ${depths[1]?.name ?? 'second depth'}`} />
              )}
            </li>
          )
        })}
      </ul>
      <ErrorAlert error={error} />
    </section>
  )
}

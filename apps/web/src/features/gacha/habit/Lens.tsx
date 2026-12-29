import type { Element, PlaceView } from '@hollowtide/contracts'
import { usePointLensMutation } from '../../../api/endpoints'
import { errorMessage } from '../../../api/errors'
import { audio } from '../../../audio/AudioManager'
import { elementIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'

interface Props { place: PlaceView; factor: number | undefined; disabled: boolean; onOdds: () => void }

// Points at one element, or at nothing. The rare do not come more often for it
export function Lens({ place: { lens, elements, habit }, factor, disabled, onOdds }: Props) {
  const [point, { isLoading, originalArgs, error }] = usePointLensMutation()
  // Turns under the finger, and back if the server says no
  const now = isLoading && originalArgs ? originalArgs.element : lens
  const choose = (element: Element | null) => {
    audio.play('lensTurn')
    void point({ element })
  }
  return (
    <fieldset className="lens" disabled={disabled} aria-busy={isLoading} data-testid="lens">
      <legend>{habit.name}</legend>
      <div className="lens-dial">
        {[...elements, null].map((element) => (
          <label key={element ?? 'off'} className="lens-stop" data-element={element ?? undefined}>
            <input type="radio" name="lens" checked={now === element} onChange={() => choose(element)} data-testid={`lens-${element ?? 'off'}`} />
            {element ? <Icon src={elementIcon(element)} size={32} /> : <i className="lens-shut" aria-hidden />}
            <span>{element ?? 'Off'}</span>
          </label>
        ))}
      </div>
      <p className="lens-word" role="status">
        {error ? errorMessage(error) : now ? <><strong className="lens-element">{now}</strong> comes {factor ? `${factor} times as often` : 'more often'} within each tier. </> : 'Pointed at nothing. Everybody comes as they please. '}
        <button type="button" className="lens-odds" onClick={onOdds} data-testid="lens-odds">What that changes</button>
      </p>
    </fieldset>
  )
}

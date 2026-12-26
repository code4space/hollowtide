import type { CoverView, Element } from '@hollowtide/contracts'
import { elementIcon, uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { Tooltip } from '../../../ui/Tooltip'
import { listed } from '../dossier/shiftArt'
import { useCrew } from './crewContext'
import './covers.css'

const Marks = ({ elements }: { elements: readonly Element[] }) => (
  <span className="roost-covers-marks">{elements.map((element) => <span key={element}><Icon src={elementIcon(element)} size={16} />{element}</span>)}</span>
)

const Foe = ({ cover: { foe, weakTo, by }, all }: { cover: CoverView; all: boolean }) => (
  <li data-covered={by.length > 0}>
    <Marks elements={foe} />
    <span className="roost-covers-weak"><i>fears</i> {weakTo.length ? <Marks elements={weakTo} /> : 'nothing'}</span>
    <span className="roost-covers-by">{by.length ? <><Icon src={uiIcon('check')} size={16} label="Covered by" /><span>{all ? 'all of them' : by.join(', ')}</span></> : 'nobody yet'}</span>
  </li>
)

// Whom the team hits on a weak spot. Known foes one by one, else every element
export function Covers() {
  const { foes, scouting: { report }, lineup: { team } } = useCrew()
  const covers = report?.covers ?? []
  if (foes?.kinds.length) {
    return (
      <section className="roost-covers" aria-label={foes.title} data-testid="covers">
        <h3>{foes.title}</h3>
        {foes.note && <p>{foes.note}</p>}
        <ul className="roost-covers-foes">
          {(covers.length ? covers : foes.kinds.map((foe): CoverView => ({ foe: [...foe], weakTo: [], by: [] }))).map((cover) => <Foe key={cover.foe.join('.')} cover={cover} all={team.length > 1 && cover.by.length === team.length} />)}
        </ul>
      </section>
    )
  }
  return (
    <section className="roost-covers" aria-label="Whom they hit hard" data-testid="covers">
      <h3>Hits hard</h3>
      <ul className="roost-covers-all">
        {covers.map(({ foe: [element], by }) => (
          <li key={element} data-covered={by.length > 0}>
            <Tooltip tap tip={by.length ? `${listed(by)} ${by.length === 1 ? 'hits' : 'hit'} ${element} foes on a weak spot.` : `Nobody hits ${element} foes on a weak spot.`}>
              <button type="button" aria-label={`${element}: ${by.length ? listed(by) : 'nobody'}`}>
                <Icon src={elementIcon(element!)} />
                {by.length > 1 && <b aria-hidden>{by.length}</b>}
              </button>
            </Tooltip>
          </li>
        ))}
      </ul>
    </section>
  )
}

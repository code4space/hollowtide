import { api } from '../../api/endpoints'
import { personOf, sceneOf } from '../../lib/art'
import { journalArt } from './journalArt'
import './office.css'

// Oddment's harbour office, where every log is kept
export function Office() {
  const { data } = api.endpoints.getPlayer.useQueryState()
  const harbour = sceneOf(data?.storyFinished ? 'harbor-tide' : 'harbor')
  return (
    <div className="office" aria-hidden>
      <div className="office-window">
        <span style={{ backgroundImage: `url(${harbour})` }} />
        <img src={journalArt('window')} alt="" draggable={false} />
      </div>
      <img className="office-hooks" src={journalArt('hooks')} alt="" draggable={false} />
      <img className="office-shelf" src={journalArt('shelf')} alt="" draggable={false} />
      <img className="office-keeper" src={personOf('odd')} alt="" draggable={false} />
    </div>
  )
}

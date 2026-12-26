import type { PlayerView } from '@hollowtide/contracts'
import { iconOf } from '../../../lib/art'
import { recordWords } from '../../../lib/counted'
import { Bar } from '../../../ui/Bar'
import { Flag } from '../../../ui/Flag'
import { Medal } from '../../../ui/Medal'
import './plate.css'

export function DrifterPlate({ player, lead }: { player: PlayerView; lead: string | null }) {
  const { username, title, flag, trainerLevel, trainerExp, trainerExpToNext, record } = player
  return (
    <section className="pixel night drifter" data-cover aria-label="You">
      <span className="drifter-port">{lead && <img src={iconOf(lead)} alt="" width={48} height={48} draggable={false} />}</span>
      <div className="drifter-who">
        <h3><span>{username}</span><Flag flag={flag} /></h3>
        <p>{title ?? 'Drifter'}</p>
      </div>
      <span className="drifter-level" data-testid="trainer-level"><Medal value={trainerLevel} /></span>
      <div className="drifter-tide">
        <Bar label="Experience" value={trainerExp} max={trainerExpToNext} color="var(--c-exp)" />
        <p>
          <span>{trainerExp} / {trainerExpToNext} EXP</span>
          <span>{recordWords(record)}</span>
        </p>
      </div>
    </section>
  )
}

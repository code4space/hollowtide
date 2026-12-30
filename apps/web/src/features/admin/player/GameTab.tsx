import type { PlayerSheet } from '@hollowtide/contracts/admin'
import { placeIcon } from '../../../lib/art'
import { counted } from '../../../lib/counted'
import { Icon } from '../../../ui/Icon'
import { Facts } from '../parts/Controls'
import { Creature } from './familiars/Creature'
import { Part } from './Part'

const fights = ({ record: { wins, losses } }: PlayerSheet) => (wins + losses ? `${wins} won, ${losses} lost (${Math.round((wins / (wins + losses)) * 100)}% won)` : 'None yet')

function doing({ busy }: PlayerSheet) {
  const words = [
    busy.battle && `in a fight (${busy.battle})`, busy.expedition && `travelling on ${busy.expedition}`, busy.spire && `on floor ${busy.spire} of the Spire`, busy.duel && 'in a duel', busy.shifts > 0 && `${busy.shifts} at the mill`,
  ].filter(Boolean)
  return words.length ? words.join(', ') : 'Nothing right now'
}

export function GameTab({ sheet }: { sheet: PlayerSheet }) {
  const finished = sheet.islands.filter((island) => island.finished).length
  return (
    <>
      <Part title="Team" note="The three that go into the next fight.">
        {sheet.team.length ? <ul className="adm-team">{sheet.team.map((familiar) => <li key={familiar.id} className="slot"><Creature familiar={familiar} detailed /></li>)}</ul> : <p className="adm-empty">No team yet. The player has not chosen a first partner.</p>}
      </Part>
      {sheet.lineups.length > 0 && (
        <Part title="Saved teams">
          <ul className="adm-lineups">{sheet.lineups.map(({ slot, name, team }) => <li key={slot}><strong>{name}</strong><span>{team.map((one) => one.name ?? 'an empty place').join(', ')}</span></li>)}</ul>
        </Part>
      )}
      <Part title="Numbers">
        <Facts
          facts={[
            ['Familiars', `${sheet.familiars} of ${counted(sheet.kinds, 'kind')}`], ['Fights', fights(sheet)],
            ['Duels', `${sheet.duels.won} won, ${sheet.duels.lost} lost, rating ${sheet.duels.rating}`], ['Title', sheet.title ?? 'None'],
            ['Favourite place', <span key="place" className="adm-with"><Icon src={placeIcon(sheet.place)} />{sheet.place}</span>], ['Guide', sheet.guide.title ? `Step ${sheet.guide.step + 1} of ${sheet.guide.of}: ${sheet.guide.title}` : 'Finished'],
            ['Islands', `${finished} of ${sheet.islands.length} finished`], ['Sleepers calmed', counted(sheet.sleepers.reduce((sum, { wins }) => sum + wins, 0), 'time')],
            ['Best floor of the Spire', sheet.towerBest || 'Not climbed yet'], ['Tide Mill', `Level ${sheet.millLevel}`], ['Doing', doing(sheet)],
          ]}
        />
      </Part>
    </>
  )
}

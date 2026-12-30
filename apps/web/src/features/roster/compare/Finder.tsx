import { useState } from 'react'
import { skipToken } from '@reduxjs/toolkit/query'
import type { CreatureView } from '@hollowtide/contracts'
import { useGetPlayerQuery, useGetRosterQuery } from '../../../api/endpoints'
import { elementIcon, iconOf, roleIcon, uiIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { useTeam } from '../team/useTeam'

const SHOWN = 12

const Row = ({ creature, place, onPick }: { creature: CreatureView; place: number; onPick: () => void }) => (
  <button type="button" className="roost-finder-row" onClick={onPick} data-testid="finder-row">
    <img src={iconOf(creature.species.sprite)} alt="" draggable={false} />
    {place > 0 && <i className="roost-finder-place"><span className="sr-only">Place </span>{place}<span className="sr-only"> in your team</span></i>}
    <span>
      <b>{creature.species.name}</b>
      <small>Lv {creature.level}, power {creature.power}</small>
    </span>
    <Icon src={roleIcon(creature.species.role)} label={creature.species.role} size={16} />
    {creature.species.elements.map((element) => <Icon key={element} src={elementIcon(element)} label={element} size={16} />)}
  </button>
)

// Your team first, everybody else by name
export function Finder({ without, onPick }: { without: readonly string[]; onPick: (id: string) => void }) {
  const [name, setName] = useState('')
  const loadout = useGetPlayerQuery().data?.loadout ?? []
  const team = useTeam(loadout).flatMap(({ data }) => data ?? [])
  const { data } = useGetRosterQuery(name.length === 1 ? skipToken : { page: 1, sort: 'power', way: 'down', search: name || undefined })
  const mates = team.filter(({ species }) => species.name.toLowerCase().includes(name.toLowerCase()))
  const others = data?.creatures.filter(({ id }) => !loadout.includes(id)) ?? []
  const rows = [...mates, ...others].filter(({ id }) => !without.includes(id)).slice(0, SHOWN)
  return (
    <div className="roost-finder">
      <label className="roost-finder-search">
        <span className="sr-only">Compare with somebody by name</span>
        <Icon src={uiIcon('magnifier')} />
        <input type="search" placeholder="Compare with..." maxLength={24} autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} data-testid="finder-search" />
      </label>
      <div className="roost-finder-list">
        {rows.map((creature) => <Row key={creature.id} creature={creature} place={loadout.indexOf(creature.id) + 1} onPick={() => onPick(creature.id)} />)}
        {data && rows.length === 0 && <p className="muted">No one answers to that.</p>}
      </div>
    </div>
  )
}

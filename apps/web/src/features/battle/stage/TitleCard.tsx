import type { BattleView } from '@hollowtide/contracts'

// A Warden steps into the light
export function TitleCard({ battle }: { battle: BattleView }) {
  const lead = battle.units.find((unit) => unit.boss)
  if (!lead) return null
  return (
    <div className="title-card" data-element={lead.elements[0]} data-testid="title-card" aria-hidden>
      <p>
        <small>Warden</small>
        <strong>{lead.name}</strong>
        {battle.boss && <span>{battle.boss.name}</span>}
      </p>
    </div>
  )
}

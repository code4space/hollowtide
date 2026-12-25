import { useState } from 'react'
import { Bar } from '../Bar'
import { Button } from '../Button'
import { Medal } from '../Medal'
import { Example } from './Example'

const HP = 240
const FULL = 100

export function Bars() {
  const [hp, setHp] = useState(200)
  const [momentum, setMomentum] = useState(60)
  return (
    <div className="gallery-grid">
      <Example code='<Bar kind="hp" label="HP" value max />'>
        <Bar kind="hp" label="HP" value={hp} max={HP} />
        <span className="hud-number">{hp}<small> / {HP}</small></span>
        <Button size="small" tone="red" onClick={() => setHp(Math.max(0, hp - 60))}>Hit</Button>
        <Button size="small" tone="green" onClick={() => setHp(HP)}>Heal</Button>
      </Example>
      <Example code='overlay={{ value, color }}'>
        <Bar kind="hp" label="HP with a barrier" value={180} max={HP} overlay={{ value: 90, color: 'var(--c-barrier)' }} />
      </Example>
      <Example code='<Bar kind="momentum" size="big" ticks={5} />'>
        <Bar kind="momentum" size="big" ticks={5} label="Momentum" value={momentum} max={FULL} />
        <Button size="small" onClick={() => setMomentum(momentum >= FULL ? 0 : momentum + 20)}>Gain</Button>
      </Example>
      <Example code='<Bar label="Step" value={3} max={7} /> counts'>
        <Bar label="Step" value={3} max={7} color="var(--c-brass)" />
      </Example>
      <Example code='<Bar size="small" />'>
        <Bar size="small" label="Experience" value={40} max={120} />
      </Example>
      <Example code='<Medal value={24} />, kind="star" | "plain", size="big"'>
        <Medal value={24} />
        <Medal value={3} kind="star" />
        <Medal value={7} kind="plain" label="Rank 7" />
        <Medal value={30} size="big" />
      </Example>
    </div>
  )
}

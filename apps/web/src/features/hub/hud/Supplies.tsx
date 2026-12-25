import { useId, useRef, useState } from 'react'
import type { Balances, Resource } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { useBack } from '../../../input/back'
import { CHARMS } from '../../../lib/game'
import { resourceIcon } from '../../../lib/art'
import { Icon } from '../../../ui/Icon'
import { Purse } from '../../../ui/Purse'
import './supplies.css'

const MONEY: Resource[] = ['draw', 'dust', 'shard']

export function Supplies({ balances }: { balances: Balances }) {
  const [open, setOpen] = useState(false)
  const pouch = useId()
  const button = useRef<HTMLButtonElement>(null)
  const charms = CHARMS.reduce((sum, charm) => sum + balances[charm], 0)
  const toggle = () => {
    audio.play('page')
    setOpen(!open)
  }
  const close = () => {
    setOpen(false)
    button.current?.focus()
  }
  useBack(open ? close : null)
  return (
    <section className="supplies" data-open={open} aria-label="Supplies">
      <Purse balances={balances} show={MONEY} />
      <button ref={button} type="button" className="btn btn-dark supplies-pouch" data-cover aria-expanded={open} aria-controls={pouch} onClick={toggle}>
        <Icon src={resourceIcon('shell')} />
        <span className="num">{charms}</span>
        <span className="sr-only">charms in your pouch</span>
      </button>
      <div id={pouch} className="pixel night supplies-charms" hidden={!open}>
        <Purse balances={balances} show={CHARMS} />
      </div>
    </section>
  )
}

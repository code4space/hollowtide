import type { CSSProperties, ReactNode } from 'react'
import { nodeIcon, spireArt, uiIcon } from '../../lib/art'
import { RewardList } from '../../ui/RewardList'
import { KIND_NAMES, type Storey } from './floors'
import { lookOf, STAIRS } from './look'
import './storey.css'

const picture = (name: string) => `url(${spireArt(name)})`

function Vault({ floor, reward, reached }: NonNullable<Storey['milestone']>) {
  return (
    <div className="vault" data-reached={reached}>
      <span className="vault-art" aria-hidden />
      <p>
        <img className="vault-chest" src={spireArt(reached ? 'chest-open' : 'chest-shut')} alt="" />
        {reached && <img className="vault-tick" src={uiIcon('check')} alt="" />}
        {reached ? 'Milestone reached' : `Milestone at floor ${floor}`}
      </p>
      <RewardList balances={reward} />
    </div>
  )
}

export function StoreyRow({ storey, party }: { storey: Storey; party: ReactNode }) {
  const { floor, kind, here, below, checkpoint, note, milestone } = storey
  const { room, lit, zone, side, size, trim } = lookOf(storey)
  const light = lit ? 'lit' : 'dark'
  const guarded = kind !== 'normal' && !below
  const style = {
    '--wall': picture(`wall-${zone}`), '--slab': picture(`slab-${zone}`), '--room': picture(`${room}-${light}`),
    '--ceiling': picture(`ceiling-${light}`), '--stairs': picture(`stairs-${STAIRS[size]}-${light}`), '--lamp': picture(guarded ? `beacon-${kind}` : `lamp-${light}`), ...(trim && { '--trim': picture(trim.name) }),
  } as CSSProperties

  return (
    <li
      className="storey" data-kind={kind} data-here={here} data-below={below} data-side={side} data-size={size} style={style}
      aria-current={here ? 'step' : undefined} data-testid={`floor-${floor}`}
    >
      <div className="storey-room">
        <span className="storey-number num"><span className="sr-only">{KIND_NAMES[kind]} </span>{floor}</span>
        <span className="storey-art" aria-hidden />
        <span className="storey-stairs" aria-hidden />
        <span className="storey-lamp" data-guarded={guarded} aria-hidden />
        {guarded && kind === 'boss' && <span className="storey-lamp" data-guarded="true" data-mirror="true" aria-hidden />}
        {trim && !guarded && <span className="storey-trim" data-narrow={trim.narrow} aria-hidden />}
        {guarded && <><span className="storey-fire" aria-hidden /><span className="storey-fire" aria-hidden /></>}
        {kind !== 'normal' && !here && <img className="storey-foe" src={nodeIcon(kind === 'boss' ? 'warden' : 'elite')} alt="" />}
        {here && party}
        <span className="storey-notes">
          {note && <em>{note}</em>}
          {checkpoint && <span className="storey-checkpoint">Checkpoint</span>}
        </span>
      </div>
      {milestone && <Vault {...milestone} />}
    </li>
  )
}

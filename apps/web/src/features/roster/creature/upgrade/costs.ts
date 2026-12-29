import type { Balances, MasteryBrief } from '@hollowtide/contracts'
import { resourceIcon, treasureIcon } from '../../../../lib/art'

export type Coin = 'dust' | 'shard' | 'echoes'
export interface Cost { coin: Coin; icon: string; amount: number; owned: number | undefined; missing: number }

const NAMES: Record<Coin, readonly [one: string, many: string]> = {
  dust: ['dust', 'dust'], shard: ['shard', 'shards'], echoes: ['echo of its family', 'echoes of its family'],
}
export const coinName = (coin: Coin, amount: number) => NAMES[coin][amount === 1 ? 0 : 1]

function costOf(coin: Coin, amount: number, owned: number | undefined): Cost {
  const icon = coin === 'echoes' ? treasureIcon('echoes') : resourceIcon(coin)
  return { coin, icon, amount, owned, missing: owned === undefined ? 0 : Math.max(0, amount - owned) }
}

interface Asked { dust?: number; shards?: number; echoes?: number }
export function costsOf({ dust = 0, shards = 0, echoes = 0 }: Asked, balances: Partial<Balances> | undefined, mastery: MasteryBrief): Cost[] {
  return [
    costOf('dust', dust, balances?.dust), costOf('shard', shards, balances?.shard), costOf('echoes', echoes, mastery.echoes),
  ].filter(({ amount }) => amount > 0)
}
export const isShort = (costs: readonly Cost[]) => costs.some(({ missing }) => missing > 0)

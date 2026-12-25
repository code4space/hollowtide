import { useCallback, useState } from 'react'
import type { Charm, EncounterView, GachaState } from '@hollowtide/contracts'

const canPay = ({ balances, lures, waiting }: GachaState, lure: Charm | null) => {
  if (waiting) return true
  const price = lures.find(({ charm }) => charm === lure)
  return price ? balances[price.charm] >= price.cost : balances.draw > 0
}
// Worth a second thought before it is sent away
const isPrecious = ({ species: { tier }, trail, meeting }: EncounterView, { pity }: GachaState) => tier >= pity.rareTier || trail || meeting === 'new'

interface Asked { lure: Charm | null; about: string }

// Calling somebody new, and what that means for whoever is here.
// About names the situation: with a new one every open question is over
export function useCalling(state: GachaState, guest: EncounterView | null, about: string, onSearch: (lure: Charm | null) => void) {
  const [asked, setAsked] = useState<Asked | null>(null)
  const [choosing, setChoosing] = useState('')
  const stay = useCallback(() => { setAsked(null); setChoosing('') }, [])
  const go = (lure: Charm | null) => {
    stay()
    onSearch(lure)
  }
  const search = (lure: Charm | null) => {
    if (!canPay(state, lure) || guest?.approach) return
    if (guest && isPrecious(guest, state)) setAsked({ lure, about })
    else go(lure)
  }
  return {
    // A yes sends the guest away
    question: guest && asked?.about === about ? { yes: () => go(asked.lure) } : null,
    choosesBait: choosing === about,
    canScatter: !state.waiting && state.lures.some(({ charm }) => canPay(state, charm)),
    chooseBait: () => setChoosing(about),
    search, stay,
  }
}

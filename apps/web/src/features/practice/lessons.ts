import type { PracticeId } from '@hollowtide/contracts'

interface Notes {
  // Who sits on the slate
  form: string
  learned: readonly [string, string, string]
}

export const NOTES: Record<PracticeId, Notes> = {
  turns: {
    form: 'thimbloom',
    learned: ['One Familiar, one move, then the next. The rope shows who.', 'The sign over a foe is what it does next. Guard if it means you.', 'Abilities do more than Attack. Then they have to rest.'],
  },
  elements: {
    form: 'buccanotter',
    learned: ['Every element beats two others, and fears two.', 'A weak hit does half as much again, and knocks a shield off.', 'No shields left means Broken: a lost turn, and everything hurts more.'],
  },
  together: {
    form: 'cinderkid',
    learned: ['Everybody\'s ability on one foe in one round is a chain.', 'A burn is an invitation. The right element sets it off.', 'The forecast names the reaction before you choose.'],
  },
  ultimates: {
    form: 'lullamoth',
    learned: ['Momentum belongs to the whole team. Weak hits fill it fastest.', 'At 100, one of them may let go. Compare before you choose.', 'A full wave you never use is only water.'],
  },
  captain: {
    form: 'brinepup',
    learned: ['A word costs Resolve, never the turn.', 'Hold the Line is for the blow you can already see coming.', 'Press the Attack goes before the hit, not after it.'],
  },
  weather: {
    form: 'kettlewren',
    learned: ['Weather is for everybody. Whoever planned for it gets the most.', 'It lifts two elements and holds two down.', 'If you do not like the sky, bring another one.'],
  },
  evolution: {
    form: 'cairnlet',
    learned: ['Its own page shows what it still waits for, knot by knot.', 'Some can become one of two. Compare first, there is no way back.', 'Strength, abilities and looks change. What it thinks of you does not.'],
  },
  catching: {
    form: 'mopewing',
    learned: ['Better bait asks nicely before you even start.', 'Touch when the ring meets the glow. Leave the odd ones alone.', 'A no still counts: it trusts you a little more next time.'],
  },
}

// These are a page of their own, the others are fights
export const PAGE_OF: Partial<Record<PracticeId, string>> = { elements: '/practice/elements', evolution: '/practice/evolution', catching: '/practice/catching' }

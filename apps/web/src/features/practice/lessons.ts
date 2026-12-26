import type { PracticeId } from '@hollowtide/contracts'

interface Notes {
  // Who sits on the slate
  form: string
  learned: readonly [string, string, string]
}

export const NOTES: Record<PracticeId, Notes> = {
  turns: {
    form: 'thimbloom',
    learned: ['The rope shows who is next, the sign shows what it will do.', 'Hit a weak spot and a shield falls. No shields left means Broken: it loses a turn.', 'When a sign means you, one Guard is cheaper than one wound.'],
  },
  elements: {
    form: 'buccanotter',
    learned: ['Every element beats two others, and fears two.', 'A weak hit does half as much again, and knocks a shield off.', 'No shields left means Broken: a lost turn, and everything hurts more.'],
  },
  together: {
    form: 'cinderkid',
    learned: ['Every ability on the same foe in the same round hits harder: a chain.', 'Set Up: one leaves a burn, the next element sets it off.', 'Momentum is shared. Give it to whoever fells something with it.'],
  },
  ultimates: {
    form: 'lullamoth',
    learned: ['Momentum belongs to the whole team. Weak hits fill it fastest.', 'At 100, one of them may let go. Compare before you choose.', 'A full wave you never use is only water.'],
  },
  captain: {
    form: 'brinepup',
    learned: ['Heal when the next blow would be the last one. Otherwise, hit.', 'A command costs Resolve, never the turn. One each round.', 'Hold the Line before their blow, Press the Attack before yours.'],
  },
  weather: {
    form: 'kettlewren',
    learned: ['A sky lifts two elements for both sides, and has a rule of its own.', 'If it helps them more than you, bring another one.', 'Change it first, then hit with what it lifts.'],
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

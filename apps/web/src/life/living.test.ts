import type { AffinityRank, NatureId } from '@hollowtide/contracts'
import { describe, expect, it } from 'vitest'
import { ACT_NAMES, actOf, beatOf, type ActName, type Call } from './acts'
import type { Shown } from './body'
import { Chooser } from './chooser'
import { Living, type LivingOptions } from './living'
import { seeded } from './random'
import { reactionOf, REACTIONS, type Reaction } from './reactions'
import { temperOf, weigh, type Soul } from './temper'

const NATURES: NatureId[] = ['playful', 'shy', 'curious', 'sleepy', 'mischievous', 'protective', 'affectionate']
const TICK = 1 / 60
const soulOf = (nature: NatureId, more: Partial<Soul> = {}): Soul => ({ form: 'brinepup', nature, mood: 'content', rank: 2, ...more })

function film(living: Living, seconds: number, each: (shown: Shown, act: ActName | null, step: number) => void = () => undefined) {
  for (let i = 0; i < seconds / TICK; i++) each(living.step(TICK), living.act, i)
}
function diary(living: Living, seconds: number): ActName[] {
  const acts: ActName[] = []
  film(living, seconds, (_, act) => { if (act && act !== acts.at(-1)) acts.push(act) })
  return acts
}

describe('acts', () => {
  it('last a sensible time and come back to where they began', () => {
    for (const name of ACT_NAMES) {
      const act = actOf(name)
      expect(beatOf(act), name).toBeGreaterThan(0.2)
      expect(beatOf(act), name).toBeLessThan(4)
      for (const curve of [act.dx, act.lift, act.lean, act.squash, act.grow]) if (curve) expect(Math.abs(curve(1) - curve(0)), name).toBeLessThan(1e-6)
    }
  })
})

describe('a living creature', () => {
  it.each(NATURES)('never jumps, whatever happens to a %s one', (nature) => {
    const living = new Living(soulOf(nature), { scene: { place: 'player' } })
    const random = seeded(7)
    let before = living.shown
    film(living, 240, (now, act, step) => {
      const [across, up] = [Math.abs(now.dx - before.dx), Math.abs(now.lift - before.lift)]
      expect(across, `${act} across at ${step}`).toBeLessThan(5)
      expect(up, `${act} up at ${step}`).toBeLessThan(5)
      expect(Math.abs(now.lean - before.lean), `${act} lean at ${step}`).toBeLessThan(0.05)
      expect(Math.abs(now.tall - before.tall), `${act} tall at ${step}`).toBeLessThan(0.05)
      if (now.flip !== before.flip || now.back !== before.back) expect(now.thin, `${act} turns at ${step}`).toBeLessThan(0.4)
      before = now
      if (step % 170 === 0) living.react(REACTIONS[Math.floor(random() * REACTIONS.length)]!)
      if (step % 410 === 0) living.face(living.side === 1 ? -1 : 1)
    })
  })

  it('never does the same twice in a row', () => {
    const soul = soulOf('playful')
    const temper = temperOf(soul)
    const chooser = new Chooser(seeded(3))
    let last: ActName | null = null
    for (let i = 0; i < 10_000; i++) {
      const next = chooser.pick(weigh(soul, temper, { place: 'page' }), i * 4)
      expect(next).not.toBe(last)
      last = next
    }
  })

  it('has a character', () => {
    const TYPICAL: Record<NatureId, ActName[]> = {
      playful: ['bounce', 'pounce', 'twirl', 'skip'], shy: ['peek', 'shrink', 'fidget'], curious: ['inspect', 'tilt', 'tiptoe'], sleepy: ['yawn', 'nod', 'rest', 'sleep'],
      mischievous: ['sneak', 'snicker', 'feint'], protective: ['guard', 'scan', 'stamp'], affectionate: ['nuzzle', 'wiggle', 'gaze'],
    }
    const shares = Object.fromEntries(NATURES.map((nature) => {
      const acts = ['a', 'b', 'c'].flatMap((seed) => diary(new Living(soulOf(nature, { seed })), 400))
      return [nature, (of: NatureId) => acts.filter((act) => TYPICAL[of].includes(act)).length / acts.length]
    })) as Record<NatureId, (of: NatureId) => number>
    for (const one of NATURES) for (const other of NATURES) if (one !== other) expect(shares[one](one), `${one} and ${other}`).toBeGreaterThan(shares[other](one) * 2)
  })

  it('moves more the livelier it is', () => {
    const busyness = (nature: NatureId) => {
      let way = 0
      const living = new Living(soulOf(nature))
      let before = living.shown
      film(living, 400, (now) => { way += Math.abs(now.lift - before.lift) + Math.abs(now.dx - before.dx); before = now })
      return way
    }
    expect(busyness('playful')).toBeGreaterThan(busyness('sleepy') * 2)
  })

  it('is never in step with another of its kind', () => {
    const [one, other] = ['first', 'second'].map((seed) => new Living(soulOf('curious', { seed })))
    let alike = 0
    film(one!, 120, (shown) => { if (other!.step(TICK).frame === shown.frame && Math.abs(other!.shown.tall - shown.tall) < 0.002) alike++ })
    expect(alike / (120 / TICK)).toBeLessThan(0.5)
    expect(diary(one!, 120)).not.toEqual(diary(other!, 120))
  })

  it('does the same again for the same seed', () => {
    const [one, other] = [0, 1].map(() => diary(new Living(soulOf('shy', { seed: 'x' })), 90))
    expect(one).toEqual(other)
  })

  it('lies down before it sleeps and gets up before it runs', () => {
    const living = new Living(soulOf('sleepy'))
    living.perform('sleep')
    expect(diary(living, 5).slice(0, 3)).toEqual(['settle', 'nodOff', 'sleep'])
    living.perform('bounce')
    expect(diary(living, 3).slice(0, 3)).toEqual(['wake', 'rise', 'bounce'])
  })

  it('opens up with rank', () => {
    const acts = (rank: AffinityRank) => diary(new Living(soulOf('curious', { rank })), 900)
    expect(acts(1)).not.toContain('own')
    expect(acts(2)).toContain('own')
    expect(reactionOf('greet', 'shy', 3)).not.toContain('rush')
    expect(reactionOf('greet', 'shy', 4)).toContain('rush')
  })

  it('sleeps by night, and night folk by day', () => {
    const asleep = (form: string, hour: number) => {
      let time = 0
      const living = new Living({ form, nature: 'curious', seed: 'n' }, { scene: { place: 'standing', hour } })
      film(living, 1200, () => { if (living.asleep) time += TICK })
      return time
    }
    expect(asleep('brinepup', 23)).toBeGreaterThan(asleep('brinepup', 12) * 1.5)
    expect(asleep('amethowl', 12)).toBeGreaterThan(asleep('amethowl', 23) * 1.5)
  })

  it('shows how a fight is going', () => {
    const acts = (nature: NatureId, more: LivingOptions['scene']) => diary(new Living(soulOf(nature), { scene: { place: 'battle', ...more } }), 200)
    expect(acts('protective', { friendLow: true })).toContain('stepUp')
    expect(acts('protective', {})).not.toContain('stepUp')
    expect(acts('shy', {})).toContain('flinch')
    expect(acts('playful', {})).toContain('bob')
    expect(acts('playful', { tired: true })).toContain('pant')
    for (const nature of NATURES) expect(acts(nature, {}).some((act) => ['rest', 'sleep'].includes(act))).toBe(false)
  })

  it('stays calm for those who asked for it', () => {
    const living = new Living(soulOf('playful'), { calm: true })
    const frames = new Set<number>()
    film(living, 200, (shown, _, step) => {
      frames.add(shown.frame)
      expect(Math.abs(shown.dx) + Math.abs(shown.lift)).toBe(0)
      expect(Math.abs(shown.lean)).toBeLessThan(0.04)
      if (step === 6000) living.react('loved')
    })
    expect(frames.size).toBeGreaterThan(5)
  })

  it('calls out through onCall, loudest when loved', () => {
    const calls: Call[] = []
    const living = new Living(soulOf('affectionate'), { onCall: (call) => calls.push(call) })
    living.react('loved')
    film(living, 2)
    expect(calls[0]).toBe('happy')
    living.react('evolve')
    film(living, 5)
    expect(calls).toContain('grow')
  })
})

describe('reactions', () => {
  it('differ by nature and by what happened', () => {
    for (const kind of REACTIONS) expect(new Set(NATURES.map((nature) => reactionOf(kind, nature).join())).size, kind).toBe(NATURES.length)
    for (const nature of NATURES) expect(new Set(REACTIONS.map((kind) => reactionOf(kind, nature).join())).size, nature).toBe(REACTIONS.length)
  })

  it.each(NATURES)('nobody mistakes loved for disliked in a %s one', (nature) => {
    const loved = reactionOf('loved', nature)
    expect(reactionOf('disliked', nature).filter((act) => loved.includes(act))).toEqual([])
  })

  it.each(['hurt', 'startled'] satisfies Reaction[])('%s comes at once, even asleep', (kind) => {
    const living = new Living(soulOf('sleepy'))
    living.perform('sleep')
    film(living, 5)
    expect(living.asleep).toBe(true)
    living.react(kind)
    living.step(TICK)
    expect(living.act).toBe(reactionOf(kind, 'sleepy')[0])
  })
})

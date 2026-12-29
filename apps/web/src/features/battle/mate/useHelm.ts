import { useEffect, useRef, useState } from 'react'
import type { BattleStep, BattleView, Stance } from '@hollowtide/contracts'
import { useAppDispatch, useAppSelector } from '../../../app/store'
import { audio, type SoundName } from '../../../audio/AudioManager'
import type { BattleSpeed } from '../../settings/settingsSlice'
import { mateTold } from '../battleSlice'

type Note = NonNullable<BattleStep['mate']>
// Missed: no answer came, but nothing speaks against another try
export type Led = { way: 'played'; note?: Note } | { way: 'missed' | 'stopped' }
export type SendLead = (stance: Stance) => Promise<Led>

// Time to read the last note, and to reach for the wheel
const BREATH_MS: Record<BattleSpeed, number> = { '1x': 700, '2x': 400, skip: 600 }
const MISSES = 2

export interface Order extends Note { stance: Stance; unit: string | null }
interface Options {
  battle: BattleView
  busy: boolean
  // Something lies over the fight
  paused: boolean
  send?: SendLead
}

const isOurTurn = ({ winner, activeUnit, units }: BattleView) => winner === null && units.some(({ id, side }) => id === activeUnit && side === 0)

// Whose hands are on the wheel. Null where nobody but the player ever steers
export function useHelm({ battle, busy, paused, send }: Options) {
  const dispatch = useAppDispatch()
  const { stance, keeps, offFor } = useAppSelector((state) => state.battle.mate)
  const speed = useAppSelector((state) => state.settings.battleSpeed)
  const [hand, setHand] = useState<{ battle: string; on: boolean } | null>(null)
  const [order, setOrder] = useState<Order | null>(null)
  const [asking, setAsking] = useState(false)
  // An instant refusal changes nothing else
  const [asked, setAsked] = useState(0)
  // Grows whenever the player gets the wheel back
  const [grip, setGrip] = useState(0)
  const misses = useRef(0)
  const holds = useRef(false)
  const { mate } = battle
  const blocked = mate?.blocked ?? null
  const byItself = keeps && !battle.boss && offFor !== battle.id
  const on = Boolean(mate && send) && !blocked && (hand?.battle === battle.id ? hand.on : byItself)
  // Its last word ends with its last move
  if (order && !on && !busy && !asking) setOrder(null)
  const steers = on && !paused && !busy && !asking && isOurTurn(battle)

  // A fight that begins in its hands
  const begins = on && hand?.battle !== battle.id
  useEffect(() => { if (begins) audio.play('mateTakes') }, [begins, battle.id])

  // Also asked by a move that comes home late
  function release(sound: SoundName = 'mateGives') {
    if (!holds.current) return
    holds.current = false
    audio.play(sound)
    setHand({ battle: battle.id, on: false })
    setGrip((times) => times + 1)
    dispatch(mateTold({ offFor: battle.id }))
  }
  function call(next: Stance) {
    if (blocked) return
    audio.play(on ? 'select' : 'mateTakes')
    misses.current = 0
    setHand({ battle: battle.id, on: true })
    dispatch(mateTold({ stance: next, offFor: null }))
  }
  async function move() {
    if (!send) return
    setAsking(true)
    const led = await send(stance)
    setAsking(false)
    setAsked((times) => times + 1)
    misses.current = led.way === 'missed' ? misses.current + 1 : 0
    if (led.way === 'played') return setOrder(led.note ? { ...led.note, stance, unit: battle.activeUnit } : null)
    if (led.way === 'stopped' || misses.current >= MISSES) release('mateNotices')
  }
  const latest = useRef(move)
  useEffect(() => {
    latest.current = move
    holds.current = on
  })
  useEffect(() => {
    if (!steers) return
    const timer = setTimeout(() => void latest.current(), BREATH_MS[speed])
    return () => clearTimeout(timer)
  }, [steers, asked, battle.version, speed])

  if (!mate || !send) return null
  return { on, grip, stance, keeps, blocked, stances: mate.stances, order, call, release: () => release(), keep: (next: boolean) => dispatch(mateTold({ keeps: next })) }
}
export type Helm = NonNullable<ReturnType<typeof useHelm>>

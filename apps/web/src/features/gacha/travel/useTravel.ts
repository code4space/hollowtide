import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { GachaState, PlaceId, PlaceView } from '@hollowtide/contracts'
import { useGoToPlaceMutation } from '../../../api/endpoints'
import { audio } from '../../../audio/AudioManager'
import { prefersReducedMotion, wait } from '../../../lib/motion'
import { homeTale, markTold } from './seen'

// Long enough to see the ferry leave and land
export const CROSSING = 1500
const CALM = 500

export interface Journey {
  // The chart is open, with this place on top
  chart: PlaceId | null
  crossing: { from: PlaceId; to: PlaceView } | null
  // Told once, after the first landing
  arrival: PlaceView | null
  error: unknown
}
const HOME: Journey = { chart: null, crossing: null, arrival: null, error: null }

export const placeIn = ({ places }: Pick<GachaState, 'places'>, id: PlaceId) => places.find((place) => place.id === id)
// Whoever came to see the player is not left standing
export const isHeld = ({ encounter, shadows }: Pick<GachaState, 'encounter' | 'shadows'>) => encounter !== null || shadows !== null

export function useTravel(state: GachaState) {
  const [journey, setJourney] = useState<Journey>(() => ({ ...HOME, arrival: homeTale(state) }))
  const [go] = useGoToPlaceMutation()
  const sailing = useRef(false)
  const gone = useRef(false)
  useEffect(() => {
    gone.current = false
    return () => { gone.current = true }
  }, [])

  const tell = (arrival: PlaceView) => setJourney({ ...HOME, arrival })
  const openChart = (at: PlaceId = state.place) => setJourney({ ...HOME, chart: at })
  const close = () => {
    if (journey.arrival) markTold(journey.arrival.id)
    setJourney(HOME)
  }

  async function sail(id: PlaceId) {
    const to = placeIn(state, id)
    if (sailing.current || !to?.open || id === state.place) return
    if (isHeld(state)) return openChart(id)
    sailing.current = true
    setJourney({ ...HOME, crossing: { from: state.place, to } })
    audio.play('wave')
    const [{ data, error }] = await Promise.all([go({ place: id }), wait(prefersReducedMotion() ? CALM : CROSSING)])
    sailing.current = false
    if (gone.current) return
    if (!data) return setJourney({ ...HOME, chart: id, error })
    const landed = placeIn(data, id)
    setJourney({ ...HOME, arrival: landed?.arrival?.length ? landed : null })
  }

  function follow({ id, open }: PlaceView) {
    setParams((all) => { all.delete('place'); return all }, { replace: true })
    if (id === state.place) return
    if (open && !isHeld(state)) void sail(id)
    else openChart(id)
  }

  // The islands lead here with the name of their hollow
  const [params, setParams] = useSearchParams()
  const wanted = state.places.find(({ id }) => id === params.get('place'))
  useEffect(() => {
    if (!wanted) return
    // Once the page stands, so that the ferry is seen leaving
    const timer = setTimeout(() => follow(wanted))
    return () => clearTimeout(timer)
    // Only the way in counts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted?.id])

  return { ...journey, openChart, close, sail, tell }
}

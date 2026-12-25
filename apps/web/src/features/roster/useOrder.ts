import { useSearchParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../app/store'
import { settingsChanged } from '../settings/settingsSlice'
import { sortOf, wayOf, type Order } from './sorts'

// An order that somebody shared as a link
export function orderIn(params: URLSearchParams): Order | null {
  const sort = sortOf(params.get('sort'))
  return sort ? { sort, way: wayOf(params.get('way')) } : null
}

const IN_ADDRESS = ['sort', 'way', 'page']

// A preference of the player. The address may lend another, and never overwrites it
export function useOrder() {
  const [params, setParams] = useSearchParams()
  const sort = useAppSelector(({ settings }) => settings.rosterSort)
  const way = useAppSelector(({ settings }) => settings.rosterWay)
  const dispatch = useAppDispatch()

  function choose(next: Order) {
    dispatch(settingsChanged({ rosterSort: next.sort, rosterWay: next.way }))
    if (!IN_ADDRESS.some((name) => params.has(name))) return
    setParams((current) => {
      const rest = new URLSearchParams(current)
      IN_ADDRESS.forEach((name) => rest.delete(name))
      return rest
    }, { replace: true, preventScrollReset: true })
  }
  return { order: orderIn(params) ?? { sort, way }, choose }
}

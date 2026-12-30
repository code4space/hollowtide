import { useEffect } from 'react'
import { useGetMillQuery } from '../../api/endpoints'

const LOOK_AGAIN = 60_000
// The server's clock may be a little behind
const GRACE = 400
const ONCE_MORE = 5000

// The mill as it is now, also after somebody finished or came home elsewhere
export function useMill() {
  const query = useGetMillQuery(undefined, { pollingInterval: LOOK_AGAIN, refetchOnMountOrArgChange: true })
  const { data, refetch } = query
  const due = data ? Math.min(...data.workers.filter(({ ready }) => !ready).map(({ endsAt }) => Date.parse(endsAt))) : Infinity
  useEffect(() => {
    if (!Number.isFinite(due)) return
    let timer = 0
    let wait = ONCE_MORE
    const ask = () => {
      void refetch()
      timer = window.setTimeout(ask, wait)
      // This device may be ahead of its time
      wait = Math.min(LOOK_AGAIN, wait * 2)
    }
    timer = window.setTimeout(ask, Math.max(0, due - Date.now()) + GRACE)
    return () => clearTimeout(timer)
  }, [due, refetch])
  useEffect(() => {
    const look = () => { if (!document.hidden) void refetch() }
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [refetch])
  return query
}

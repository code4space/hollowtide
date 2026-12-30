import { useEffect, useState, type RefObject } from 'react'
import { iconOf } from '../../../lib/art'

// Longest pause within one glide
const REST = 260

function useMoving() {
  const [moving, setMoving] = useState(false)
  useEffect(() => {
    let timer = 0
    const move = () => {
      setMoving(true)
      clearTimeout(timer)
      timer = window.setTimeout(() => setMoving(false), REST)
    }
    window.addEventListener('scroll', move, { passive: true })
    return () => {
      clearTimeout(timer)
      window.removeEventListener('scroll', move)
    }
  }, [])
  return moving
}

// Goes down with whoever reads on. Your first Familiar looks out
export function BellLine({ bell, lead }: { bell: RefObject<HTMLDivElement | null>; lead: string | null }) {
  const moving = useMoving()
  return (
    <div className="bell-line" aria-hidden>
      <div ref={bell} className="bell" data-moving={moving}>
        <span className="bell-window">{lead && <img src={iconOf(lead)} alt="" draggable={false} />}</span>
        <i className="bubble" /><i className="bubble" /><i className="bubble" />
      </div>
    </div>
  )
}

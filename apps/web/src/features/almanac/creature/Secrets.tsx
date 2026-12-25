import { useEffect, useRef, useState } from 'react'
import type { AlmanacSecret } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { STEPS } from '../chapters'
import { isBroken, keepBroken } from './seals'

const HOLD = 1100

// Breaks the first time the player sees it open
function useBreaking(seal: string, open: boolean) {
  const box = useRef<HTMLLIElement>(null)
  const [state, setState] = useState<'sealed' | 'breaking' | 'open'>(() => (open ? (isBroken(seal) ? 'open' : 'sealed') : 'sealed'))
  useEffect(() => {
    if (!open || !box.current || isBroken(seal)) return
    let timer = 0
    const crack = () => {
      keepBroken(seal)
      audio.play('shatter')
      setState('breaking')
      timer = window.setTimeout(() => setState('open'), HOLD)
    }
    if (typeof IntersectionObserver === 'undefined') {
      timer = window.setTimeout(crack, 0)
      return () => window.clearTimeout(timer)
    }
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry!.isIntersecting) return
      watch.disconnect()
      crack()
    }, { threshold: 0.8 })
    watch.observe(box.current)
    return () => { watch.disconnect(); window.clearTimeout(timer) }
  }, [seal, open])
  return { box, state }
}

function Secret({ seal, hint, text, opensAt }: AlmanacSecret & { seal: string }) {
  const { box, state } = useBreaking(seal, Boolean(text))
  const locked = !text
  return (
    <li ref={box} className="secret" data-state={locked ? 'locked' : state} data-testid="almanac-secret">
      <span className="secret-seal" aria-hidden>
        {(locked || state === 'sealed' ? ['whole'] : ['left', 'right']).map((part) => <img key={part} src={`/book/seal/secret-${part}.png`} alt="" />)}
      </span>
      <div>
        <p className="secret-hint">{hint}</p>
        {locked
          ? <p className="secret-key">The seal gives way at <strong>{STEPS[opensAt - 1]}</strong>.</p>
          : <p className="secret-text">{text}</p>}
      </div>
    </li>
  )
}

export const Secrets = ({ id, secrets }: { id: number; secrets: readonly AlmanacSecret[] }) => (
  <section className="passage">
    <h3>Secrets</h3>
    <ul className="secrets">{secrets.map((secret, i) => <Secret key={secret.hint} seal={`${id}-${i}`} {...secret} />)}</ul>
  </section>
)

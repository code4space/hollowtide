import { useEffect, useState } from 'react'
import { audio } from '../../../audio/AudioManager'
import './resolve.css'

interface Props {
  value: number
  most: number
  // What the chosen command would take
  spend?: number
  rival?: boolean
}

// Courage, one lamp each
export function Resolve({ value, most, spend = 0, rival = false }: Props) {
  const [{ now, before }, setSeen] = useState({ now: value, before: value })
  if (now !== value) setSeen({ now: value, before: now })
  const grew = now > before

  useEffect(() => {
    if (grew && !rival) audio.play('resolve')
  }, [grew, now, rival])

  return (
    <span className="resolve" data-rival={rival} role="meter" aria-label={rival ? 'Their Resolve' : 'Resolve'} aria-valuemin={0} aria-valuemax={most} aria-valuenow={value} title={`${rival ? 'Their ' : ''}Resolve ${value} of ${most}`}>
      {Array.from({ length: most }, (_, at) => (
        <i key={at} data-lit={at < value} data-new={(grew && at >= before && at < value) || undefined} data-spend={(at < value && at >= value - spend) || undefined} />
      ))}
    </span>
  )
}

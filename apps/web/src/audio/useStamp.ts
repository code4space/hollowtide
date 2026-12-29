import { useEffect } from 'react'
import { prefersReducedMotion } from '../lib/motion.ts'
import { useOwnSounds } from './OwnSounds.ts'

/** Wax, at the moment the seal touches the paper. */
export function useStamp(sealed: boolean, falls: number) {
  const sounds = useOwnSounds()
  useEffect(() => {
    if (sealed) sounds.play('waxSeal', { delay: prefersReducedMotion() ? 0 : falls })
  }, [sounds, sealed, falls])
}

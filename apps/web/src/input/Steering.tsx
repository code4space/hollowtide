import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { FocusFrame } from './FocusFrame'
import { handleKey } from './keydown'
import { KeysSheet } from './KeysSheet'
import { arriveAt, findMark, remember, wantedStart, whenThere } from './memory'
import { inputMode, setInputMode } from './mode'
import { focusOn, rememberBox } from './move'
import { topDialog } from './reach'
import { activeShortcuts, type ShortcutGroup } from './shortcuts'

// Mounted once, steers every screen
export function Steering() {
  const { pathname } = useLocation()
  const path = useRef(pathname)
  const [help, setHelp] = useState<ShortcutGroup[] | null>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => handleKey(event, () => !topDialog() && setHelp(activeShortcuts()))
    const onPointer = () => setInputMode('pointer')
    const onFocus = ({ target }: FocusEvent) => {
      if (!(target instanceof HTMLElement)) return
      rememberBox(target)
      if (!topDialog()) remember(path.current, target)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('pointerdown', onPointer, true)
    document.addEventListener('focusin', onFocus)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('pointerdown', onPointer, true)
      document.removeEventListener('focusin', onFocus)
    }
  }, [])

  useEffect(() => {
    path.current = pathname
    const mark = arriveAt(pathname)
    rememberBox(null)
    if (inputMode() !== 'keys') return
    return whenThere(() => (mark && findMark(mark)) ?? wantedStart(), focusOn)
  }, [pathname])

  return (
    <>
      <FocusFrame />
      {help && <KeysSheet groups={help} onClose={() => setHelp(null)} />}
    </>
  )
}

import type { PointerEvent } from 'react'
import { audio } from '../audio/AudioManager'

export const pressed = () => { audio.play('press') }

// Only for the main menu and the brass plate of a screen
export const hovered = ({ pointerType }: PointerEvent) => {
  if (pointerType === 'mouse') audio.play('hover')
}

import type { ButtonHTMLAttributes } from 'react'
import { audio } from '../audio/AudioManager'
import { Icon } from './Icon'
import { KeyHint } from './KeyCap'

export type Tone = 'white' | 'red' | 'orange' | 'green' | 'blue' | 'purple' | 'yellow' | 'dark'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone
  // Primary is the one brass plate of a screen
  weight?: 'primary' | 'normal' | 'quiet'
  size?: 'small' | 'big'
  // Path from lib/art
  icon?: string
  // Shows the key, useShortcuts makes it work
  hint?: string
}

export function Button({ tone = 'white', weight = 'normal', size, icon, hint, className = '', onClick, type = 'button', children, ...rest }: Props) {
  const plate = { primary: 'btn-yellow', normal: `btn-${tone}`, quiet: 'btn-quiet' }[weight]
  return (
    <button
      aria-keyshortcuts={hint}
      {...rest}
      type={type}
      className={`btn ${plate} ${size ? `btn-${size}` : ''} ${className}`}
      onClick={(event) => {
        audio.play('click')
        onClick?.(event)
      }}
    >
      {icon && <Icon src={icon} />}
      {children}
      {hint && <KeyHint name={hint} />}
    </button>
  )
}

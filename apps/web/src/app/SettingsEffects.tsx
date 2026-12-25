import { useEffect } from 'react'
import { audio } from '../audio/AudioManager'
import { SETTINGS_KEY, toMix } from '../features/settings/settingsSlice'
import { useAppSelector } from './store'
import './app.css'

export function SettingsEffects() {
  const settings = useAppSelector((state) => state.settings)

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch {
      // Kept until the page closes
    }
    audio.configure(toMix(settings))
    document.documentElement.dataset.motion = settings.reducedMotion ? 'reduced' : 'full'
  }, [settings])

  // browsers require a user gesture
  useEffect(() => {
    const unlock = () => audio.unlock()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  return null
}

import { useEffect } from 'react'
import { audio } from '../audio/AudioManager'
import { loadSettings, SETTINGS_KEY, settingsChanged, toMix } from '../features/settings/settingsSlice'
import { useAppDispatch, useAppSelector } from './store'
import './app.css'

export function SettingsEffects() {
  const settings = useAppSelector((state) => state.settings)
  const dispatch = useAppDispatch()

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch {
      // Kept until the page closes
    }
    audio.configure(toMix(settings))
    document.documentElement.dataset.motion = settings.reducedMotion ? 'reduced' : 'full'
  }, [settings])

  // An older tab must not write back what another one changed
  useEffect(() => {
    const follow = ({ key }: StorageEvent) => { if (key === SETTINGS_KEY) dispatch(settingsChanged(loadSettings())) }
    window.addEventListener('storage', follow)
    return () => window.removeEventListener('storage', follow)
  }, [dispatch])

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

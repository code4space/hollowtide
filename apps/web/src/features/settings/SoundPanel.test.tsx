import { fireEvent, render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { expect, it } from 'vitest'
import { createStore } from '../../app/store'
import { SoundPanel } from './SoundPanel'

it('sets the surroundings apart from music and effects', () => {
  const store = createStore()
  render(<Provider store={store}><SoundPanel /></Provider>)
  const volume = screen.getByRole('slider', { name: 'Surroundings volume' })
  expect(volume).toHaveProperty('value', '60')
  fireEvent.change(volume, { target: { value: '35' } })
  fireEvent.click(screen.getByRole('switch', { name: /Surroundings/ }))
  expect(store.getState().settings).toMatchObject({ ambienceVolume: 35, ambienceOn: false, musicVolume: 60, sfxVolume: 50 })
  expect(volume).toHaveProperty('disabled', true)
})

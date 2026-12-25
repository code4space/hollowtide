import { useEffect, useState, type PointerEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useChooseStarterMutation, useGetPlayerQuery, useGetStarterQuery } from '../../api/endpoints'
import { audio } from '../../audio/AudioManager'
import { personOf } from '../../lib/art'
import { Button } from '../../ui/Button'
import { Screen } from '../../ui/Screen'
import { EmptyState, QueryState } from '../../ui/states'
import { Backdrop } from '../../stage/Backdrop'
import { useStage } from '../../stage/useStage'
import { Landing } from './Landing'
import { Jetty } from './scene/Jetty'
import './starter.css'

const FIRST_LIGHT = ['#a8b8dc', '#f3cfca', '#c08a66'] as const

const Waiting = () => (
  <p className="pill landing-wait" role="status" data-testid="skeleton">
    Three heads look up...
  </p>
)

export default function StarterPage() {
  const player = useGetPlayerQuery().data
  const starter = useGetStarterQuery()
  const [choose, choice] = useChooseStarterMutation()
  const [picked, setPicked] = useState<number | null>(null)
  const { canvas, play, view } = useStage(Jetty.open)
  const navigate = useNavigate()
  const options = starter.data?.options

  useEffect(() => play?.invite(options ?? []), [play, options])
  useEffect(() => play?.choose(options?.findIndex(({ id }) => id === picked) ?? -1), [play, options, picked])

  if (player && !player.needsStarter) return <Navigate to="/" replace />

  async function confirm(speciesId: number) {
    const result = await choose(speciesId)
    if (!result.data) return
    audio.play('notify')
    navigate('/')
  }

  const follow = ({ clientX, pointerType }: PointerEvent) => {
    if (pointerType === 'mouse') play?.point((clientX / window.innerWidth) * 2 - 1)
  }

  return (
    <Screen title="Your first friend" back={null} scene="title/dawn/sky" clearScene testId="screen-starter">
      <Backdrop canvas={canvas} view={view} ready={play !== null} colors={FIRST_LIGHT} />
      <div className="landing" onPointerMove={follow}>
        <div className="pixel perrin-says">
          <img src={personOf('perrin')} alt="" width={96} height={96} draggable={false} />
          <p>
            <strong>Perrin, ferry keeper</strong>
            Found three of them stranded past the slipway. Water went out, never came back. Take one. I am not feeding all
            three.
          </p>
        </div>
        <QueryState query={starter} skeleton={<Waiting />}>
          {(data) =>
            data.options.length === 0 ? (
              <EmptyState title="The shore is empty">
                <Button tone="orange" onClick={() => starter.refetch()}>
                  Look again
                </Button>
              </EmptyState>
            ) : (
              <Landing
                options={data.options}
                view={view}
                picked={picked}
                onPick={setPicked}
                onConfirm={(speciesId) => void confirm(speciesId)}
                waiting={choice.isLoading}
                error={choice.error}
              />
            )
          }
        </QueryState>
      </div>
    </Screen>
  )
}

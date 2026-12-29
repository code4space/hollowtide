import type { CSSProperties } from 'react'
import { useGetPlayerQuery } from '../../api/endpoints'
import { usePart } from '../../audio/usePart'
import { Screen } from '../../ui/Screen'
import { ErrorState } from '../../ui/states'
import { frame } from '../hub/scene/camera'
import { firstColors } from '../hub/scene/firstColors'
import { hourNow } from '../hub/scene/light'
import { useViewport } from '../hub/viewport'
import { Mill } from './Mill'
import { useMill } from './useMill'
import './mill.css'

export default function MillPage() {
  const player = useGetPlayerQuery()
  const mill = useMill()
  usePart('mill')
  const broken = [player, mill].find(({ isError, data }) => isError && !data)
  const { width, height } = useViewport()
  // Frames and scene share one size of pixel
  const pixel = Math.max(2, frame(width, height, 0).scale)
  return (
    <div className="mill-page" style={{ '--u': `${pixel}px` } as CSSProperties}>
      <Screen title="The Tide Mill" hideTitle scene={broken ? undefined : null} track="harbor" air="mill" testId="screen-mill">
        {broken && <ErrorState error={broken.error} onRetry={broken.refetch} />}
        {!broken && (player.data && mill.data
          ? <Mill mill={mill.data} player={player.data} />
          : <div className="mill" style={{ background: firstColors(hourNow()) }} role="status" data-testid="skeleton"><span className="sr-only">Loading</span></div>)}
      </Screen>
    </div>
  )
}

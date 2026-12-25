import type { CSSProperties } from 'react'
import { useGetCoveQuery, useGetPlayerQuery, useGetStarterQuery } from '../../api/endpoints'
import { Screen } from '../../ui/Screen'
import { ErrorState } from '../../ui/states'
import { firstColors } from '../hub/scene/firstColors'
import { hourNow } from '../hub/scene/light'
import { useViewport } from '../hub/viewport'
import { Cove } from './Cove'
import { lensFor } from './scene/camera'

export default function CovePage() {
  const player = useGetPlayerQuery()
  const cove = useGetCoveQuery()
  const alone = player.data?.needsStarter ?? false
  // The three turn up once you have looked around
  const met = alone && player.data!.journey.open.includes('starter')
  const starter = useGetStarterQuery(undefined, { skip: !met })
  const broken = [player, cove].find(({ isError, data }) => isError && !data)
  const ready = player.data && cove.data

  const { width, height } = useViewport()
  // Frames and scene share one size of pixel
  const pixel = Math.max(2, Math.floor(lensFor(width, height).scale))

  return (
    <div className="cove-page" style={{ '--u': `${pixel}px` } as CSSProperties}>
      <Screen title="The Cove" hideTitle back={player.data?.journey.open.includes('harbour') ? '/' : null} scene={null} track="cove" tide={cove.data?.tide?.id ?? null} testId="screen-cove">
        {broken && <ErrorState error={broken.error} onRetry={broken.refetch} />}
        {!broken && !ready && <div className="cove" style={{ background: firstColors(hourNow()) }} role="status" data-testid="skeleton"><span className="sr-only">Loading</span></div>}
        {ready && !broken && <Cove cove={cove.data!} player={player.data!} strangers={starter.data?.options ?? NOBODY} lost={met && starter.isError ? starter : null} refetch={cove.refetch} />}
      </Screen>
    </div>
  )
}
const NOBODY: never[] = []

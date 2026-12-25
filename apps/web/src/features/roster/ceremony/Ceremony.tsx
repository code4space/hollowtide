import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { CreatureView, EvolveResult } from '@hollowtide/contracts'
import { useGetAlmanacPageQuery } from '../../../api/endpoints'
import { Button } from '../../../ui/Button'
import { LostPage } from './LostPage'
import { NameBoard } from './NameBoard'
import { gainsOf, newsOf } from './news'
import { NewsList } from './NewsList'
import { useRite } from './useRite'
import './ceremony.css'

interface Props {
  before: CreatureView
  // Null until the server has answered
  result: EvolveResult | null
  onDone: () => void
}

function useOpenDialog() {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) {
      if (dialog.showModal) dialog.showModal()
      else dialog.setAttribute('open', '')
      // Enter must not skip it by accident
      dialog.focus()
    }
    return () => dialog?.close?.()
  }, [])
  return ref
}

export function Ceremony({ before, result, onDone }: Props) {
  const dialog = useOpenDialog()
  const canvas = useRef<HTMLCanvasElement>(null)
  const to = result?.creature.species ?? null
  const entry = useGetAlmanacPageQuery(to?.id ?? 0, { skip: !to, refetchOnMountOrArgChange: true }).data?.entry
  const news = useMemo(() => (result ? newsOf(before, result) : []), [before, result])
  const { frame, step, shown, skip } = useRite(canvas, { from: before.species, to, news: news.length + 1 })
  const [turned, setTurned] = useState(false)
  const lost = entry?.source === 'branch'

  const goOn = () => (lost && !turned ? setTurned(true) : onDone())
  const stage = {
    '--dot': `${frame.scale}px`,
    '--foot-x': `${frame.x * frame.scale}px`,
    '--foot-y': `${frame.y * frame.scale}px`,
  } as CSSProperties

  return (
    <dialog
      ref={dialog}
      className="evo-rite"
      style={stage}
      tabIndex={-1}
      data-tall={window.innerHeight > window.innerWidth}
      data-shown={shown}
      data-turned={turned}
      aria-label="Evolution"
      data-testid="evolution-show"
      onCancel={(event) => {
        event.preventDefault()
        if (step.done) goOn()
        else skip()
      }}
    >
      <canvas ref={canvas} className="evo-rite-canvas" width={frame.width} height={frame.height} aria-hidden />
      <p className="sr-only" role="status">{step.named && to ? `${before.species.name} became ${to.name}.` : ''}</p>
      {to && turned && <LostPage species={to} />}
      {to && result && !turned && (
        <>
          {step.named && <NameBoard species={to} epithet={entry?.epithet} />}
          <NewsList gains={gainsOf(result)} news={news} shown={step.news} />
        </>
      )}
      {step.done
        ? <Button key={String(turned)} autoFocus weight="primary" className="evo-rite-go" onClick={goOn} data-testid="evolve-done">Keep going</Button>
        : result && <Button tone="dark" className="evo-rite-skip" onClick={skip} data-testid="evolve-skip">Skip</Button>}
    </dialog>
  )
}

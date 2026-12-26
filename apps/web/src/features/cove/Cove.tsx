import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import type { CoveView, PlayerView, SpeciesView } from '@hollowtide/contracts'
import { audio } from '../../audio/AudioManager'
import { useVoices } from '../../audio/useVoices'
import { useBack, useOwnArrows, useShortcuts } from '../../input'
import { ErrorState } from '../../ui/states'
import { useHush } from '../guide/hush'
import { firstColors } from '../hub/scene/firstColors'
import { useViewport } from '../hub/viewport'
import { Bubble } from './hud/Bubble'
import { CareWheel } from './hud/CareWheel'
import { FindCard, FindShelf } from './hud/Finds'
import { Places } from './hud/Places'
import { Prompt } from './hud/Prompt'
import { Stall } from './hud/Stall'
import { StoryBox } from './hud/StoryBox'
import { StrangerCard } from './hud/StrangerCard'
import { TideSign } from './hud/TideSign'
import type { CoveStage, CoveState } from './scene/stage'
import { useCoveStage, useCoveTime } from './scene/useCoveStage'
import type { Target } from './targets'
import { useCoveActs } from './useCoveActs'
import { useHour } from './useHour'
import { useWalkKeys } from './useWalkKeys'
import { COMPANY, LANDMARK_NAMES, MANNERS, STEPS, WAKING } from './words'
import { coveWishes } from './wishes'
import './cove.css'

interface Props {
  cove: CoveView
  player: PlayerView
  strangers: readonly SpeciesView[]
  // Set if the three could not be asked for
  lost: { error?: unknown; refetch: () => unknown } | null
  refetch: () => unknown
}

const SHORT_WORDS = 5200
const WHEEL_ROOM = 172
const PLATE_ROOM = 252
const LOW = 460
const PROMPT_EDGE = 8
const between = (value: number, low: number, high: number) => Math.max(low, Math.min(Math.max(low, high), value))

export function Cove({ cove, player, strangers, lost, refetch }: Props) {
  const { width, height } = useViewport()
  const [canvas, story, prompt, wheel, bubble] = [useRef<HTMLCanvasElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)]
  const [target, setTarget] = useState<Target | null>(null)
  const [places, setPlaces] = useState<readonly Target[] | null>(null)
  const step = player.journey.step?.id ?? null
  const ashore = player.needsStarter && step === 'ashore'
  const [waking, setWaking] = useState(ashore && player.journey.step!.progress === 0)
  const [company, setCompany] = useState(false)
  const hour = useHour(player.needsStarter)
  const wished = coveWishes().event
  const tide = wished === 'none' ? null : wished ?? cove.tide?.id ?? null

  const { stage, failed, retry } = useCoveStage(canvas, {
    sound: (name, { pitch, delay = 0 } = {}) => audio.play(name, { pitch, delay: delay * 1000 }),
    say: (text) => acts.tellNext({ text }),
    onStep: (surface) => audio.play(STEPS[surface][0], { pitch: STEPS[surface][1] }),
    onTarget: setTarget,
  })
  const acts = useCoveActs({ stage, corners: cove.corners, refetch })
  const { panel, tale, tell, tellNext, readOn, answer, seen, searching, use, close } = acts
  const free = panel === null && !waking
  useVoices([...cove.crew.map(({ species, bond }) => ({ form: species.sprite, own: bond.look.voice })), ...strangers.map(({ sprite }) => sprite)])

  const state = useMemo<CoveState>(() => ({
    corners: cove.corners, spots: cove.spots.map((spot) => (spot.id === searching ? { ...spot, searched: false } : spot)), finds: cove.finds.map(({ id }) => id),
    tide, tideBack: coveWishes().tideBack ?? player.storyFinished, hour, alone: player.needsStarter,
    landmarks: ashore ? LANDMARK_NAMES.map(([id, name]) => ({ id, name, seen: seen.includes(id) || cove.looked.includes(id) })) : [],
  }), [cove, searching, tide, player.storyFinished, player.needsStarter, hour, ashore, seen])

  // Whoever arrives late still joins an open list
  const listAgain = useCallback(() => setPlaces((open) => open && (stage?.listed() ?? [])), [stage])

  useEffect(() => stage?.set(state), [stage, state])
  useEffect(() => stage?.frame(width, height, window.devicePixelRatio), [stage, width, height, state])
  useEffect(() => void stage?.invite(cove.crew).then(listAgain), [stage, cove.crew, listAgain])
  useEffect(() => {
    if (!stage || ashore || !player.needsStarter || !strangers.length) return
    void stage.strand(strangers).then(() => {
      listAgain()
      setCompany(true)
      tellNext({ text: COMPANY, stays: true })
    })
  }, [stage, ashore, player.needsStarter, strangers, tellNext, listAgain])
  useEffect(() => {
    const { at } = coveWishes()
    if (at) stage?.put(at)
    else if (waking) stage?.sleep()
  }, [stage, waking])

  useCoveTime(stage, (now: CoveStage) => {
    const at = target && now.screenOf(target.id)
    if (prompt.current && at) {
      // The longest name stays on a narrow screen
      const half = ((prompt.current.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0) / 2 + PROMPT_EDGE
      move(prompt.current, between(at[0], half, width - half), between(at[1], 96, height - 40))
    }
    const cared = panel?.kind === 'care' ? now.screenOf(`familiar:${panel.id}`) : null
    if (wheel.current && cared) move(wheel.current, between(cared[0], WHEEL_ROOM, width - WHEEL_ROOM), height < LOW ? height / 2 : between(cared[1] + 44 * now.scale, WHEEL_ROOM + 30, height - PLATE_ROOM))
    const speaker = answer && now.screenOf(`familiar:${answer.id}`)
    if (bubble.current && speaker) move(bubble.current, between(speaker[0], 150, width - 150), Math.max(speaker[1], 130))
  })
  useEffect(() => {
    if (!tale || tale.stays) return
    const timer = setTimeout(() => tell(null), SHORT_WORDS)
    return () => clearTimeout(timer)
  }, [tale, tell])

  function goTo(id: string) {
    if (!stage || acts.busy) return
    setPlaces(null)
    tell(null)
    stage.goTo(id, use)
  }
  function goOn() {
    if (waking) {
      setWaking(false)
      stage?.rise()
    }
    readOn()
  }
  const told = waking ? { text: WAKING, stays: true } : tale
  const text = told?.text
  // The text may lie over the beach, never over who it is about
  useLayoutEffect(() => stage?.cover(text && story.current ? Math.max(0, height - story.current.getBoundingClientRect().top) : 0), [stage, story, text, width, height])
  const answerKey = () => (told?.stays ? goOn() : target && goTo(target.id))
  // The three are still on their way
  const expecting = player.needsStarter && !ashore && !company && !lost && !failed
  // The care wheel has hints of its own
  useHush(expecting || told?.stays === true || answer !== null || (panel !== null && panel.kind !== 'care'))
  // The list may reach up to his card
  useHush(places !== null, 'aside')
  const lookAround = () => setPlaces((open) => (open ? null : (stage?.listed() ?? [])))

  useWalkKeys(stage, free && !places)
  useOwnArrows(free && !places)
  useShortcuts({ Enter: { label: 'Do what the sign says', run: answerKey }, Space: answerKey, l: { label: 'Look around', run: lookAround } }, { title: 'The Cove', active: panel === null })
  useBack(places ? () => setPlaces(null) : told?.stays ? goOn : null)

  const cared = panel?.kind === 'care' ? cove.crew.find(({ id }) => id === panel.id) : null
  const stranger = panel?.kind === 'stranger' ? strangers.find(({ id }) => `stranger:${id}` === panel.id) : null

  function tap({ clientX, clientY, button }: PointerEvent) {
    if (cared && !button) return answer ? acts.hush() : close()
    if (!stage || !free || button) return
    setPlaces(null)
    if (told?.stays) readOn()
    const hit = stage.under(clientX, clientY)
    if (hit) goTo(hit.id)
    else stage.walkTo(...stage.camera.toWorld(clientX, clientY))
  }

  return (
    <div className="cove" style={{ background: firstColors(hour) }}>
      <div className="cove-scene" onPointerDown={tap} data-waking={waking || undefined}>
        <canvas ref={canvas} data-ready={stage !== null} aria-hidden />
      </div>
      {!stage && !failed && <p className="pill cove-wait" role="status" data-testid="skeleton">Shaking the sand out...</p>}
      {lost && <div className="cove-failed"><ErrorState error={lost.error} onRetry={lost.refetch} /></div>}
      {failed && <div className="cove-failed"><ErrorState error={null} onRetry={retry} /></div>}
      {stage && (
        <>
          {free && !told?.stays && <Prompt target={target} onUse={answerKey} box={prompt} />}
          {cared && (
            <CareWheel creature={cared} balances={player.balances} bonded={player.journey.open.includes('bonds')} busy={acts.busy || answer !== null} onSkip={acts.hush} onCare={(act, item) => void acts.tend(cared.id, act, item)} onClose={close} box={wheel} />
          )}
          {answer && <Bubble key={answer.key} answer={answer} box={bubble} onEnd={acts.hush} />}
          {stranger && (
            <StrangerCard species={stranger} options={strangers} manner={MANNERS[stage.mannerOf(`stranger:${stranger.id}`)]} waiting={acts.busy} error={acts.choice.error} onChoose={() => void acts.befriend(stranger.id, stranger.name)} onClose={close} />
          )}
          {panel?.kind === 'find' && <FindCard find={panel.find} onClose={close} />}
          {panel?.kind === 'shelf' && <FindShelf finds={cove.finds} onClose={close} />}
          {panel?.kind === 'stall' && <Stall balances={player.balances} left={cove.swapsLeft} onClose={close} />}
          {cove.tide && <TideSign tide={cove.tide} />}
          {free && <Places open={places !== null} targets={places ?? []} onToggle={lookAround} onGo={(place) => goTo(place.id)} />}
          <StoryBox tale={told} onClose={goOn} box={story} />
        </>
      )}
    </div>
  )
}

// Whole pixels, or the letters swim
function move(element: HTMLElement, x: number, y: number) {
  element.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
}

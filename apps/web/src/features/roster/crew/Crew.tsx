import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { CreatureView, ScoutRule } from '@hollowtide/contracts'
import { audio } from '../../../audio/AudioManager'
import { useBack, useShortcuts } from '../../../input'
import { inputMode } from '../../../input/mode'
import { strategyIcon, uiIcon } from '../../../lib/art'
import { TEAM_SIZE } from '../../../lib/game'
import { Button } from '../../../ui/Button'
import { CompareSheet } from '../compare/CompareSheet'
import { DryRunSheet } from '../lineups/DryRunSheet'
import { IdeasSheet } from '../lineups/IdeasSheet'
import { OwnShape } from '../lineups/OwnShape'
import { useOwnShape } from '../lineups/useOwnShape'
import { Shelves } from '../Shelves'
import { useLineupKeys, type Lineup } from '../team/useLineup'
import { useSuggestion } from '../team/useSuggestion'
import { useTeam } from '../team/useTeam'
import { useShelf } from '../useShelf'
import { Covers } from './Covers'
import { CrewProvider, planFor, type CrewModel } from './crewContext'
import { CrewTile } from './CrewTile'
import { Dock, UndoButton } from './Dock'
import { createGaze, lookedAt, usePinned } from './gaze'
import { Looking } from './Looking'
import { outlookOf, type Foes, type Unavailable } from './outlook'
import { Readiness, type Seek } from './Readiness'
import { Stage, type StageLook } from './Stage'
import { Together } from './Together'
import { useFit } from './useFit'
import { useOffstage } from './useOffstage'
import { useScout } from './useScout'
import './crew.css'

export interface CrewStart {
  label: string
  run: () => void
  // Shown instead of the label while the server answers
  busy?: string | false
  // Why it cannot begin yet. Too few members are told anyway
  blocked?: string | false
  // A plain plate, for what will ask once more
  grave?: boolean
  testId?: string
}

export interface CrewProps {
  // From useLineup(teamToStartWith), so the page always knows the team
  lineup: Lineup
  start: CrewStart
  look?: Partial<StageLook>
  // Fewest that may go, 1 unless told otherwise
  least?: number
  // Everything known about the coming fight
  foes?: Foes
  // Even for duels, where all have the same level
  rule?: ScoutRule
  // One line about this place
  hint?: ReactNode
  unavailable?: Unavailable
  // Buttons on the stage
  tools?: ReactNode
  // More to decide, below the team
  children?: ReactNode
  // Lies over another page
  sheet?: boolean
}

const NOBODY: CreatureView[] = []
const ALL_FREE: Unavailable = new Map()
// The server answers for this many at once
const MOST_LOOKS = 48
const PLAIN: StageLook = { title: 'Your team' }

const idsOf = (creatures: readonly (CreatureView | undefined | null)[]) => [...new Set(creatures.flatMap((creature) => creature?.id ?? []))]
const blockedBy = (size: number, least: number, own: CrewStart['blocked']) => (size === 0 ? 'Bring at least one.' : size < least ? `Pick ${least - size} more.` : own || null)

// Choosing a team with everything about everybody at hand. The one screen for every place that needs a team
export function Crew({ lineup, start, look, least = 1, foes, rule, hint, unavailable = ALL_FREE, tools, children, sheet = false }: CrewProps) {
  const { team, open, roster, stage, undo, canUndo } = lineup
  useLineupKeys(lineup)
  const [gaze] = useState(createGaze)
  const pinned = usePinned(gaze)
  const [beside, setBeside] = useState<string[] | null>(null)
  const [asking, setAsking] = useState<'ideas' | 'trying' | null>(null)
  const dossier = useRef<HTMLElement>(null)
  const fit = useFit()
  const members = useTeam(team)
  const outlook = outlookOf(foes, rule)
  const shelf = useShelf({ team, outlook })
  const page = shelf.roster.data?.creatures ?? NOBODY
  const looks = idsOf([...members.map(({ data }) => data), pinned, ...page]).slice(0, MOST_LOOKS)
  const scouting = useScout(team, looks, outlook, !shelf.roster.isLoading)
  const suggestion = useSuggestion(lineup, outlook, [...unavailable.keys()])
  const shape = useOwnShape(scouting, team)
  const offstage = useOffstage(stage)
  const model: CrewModel = { lineup, members, scouting, shape, gaze, unavailable, foes, fit }
  const milling = members.find(({ data }) => data?.awayUntil)?.data?.species.name
  const blocked = blockedBy(team.length, least, milling ? `${milling} is at the mill.` : start.blocked)
  const leaving = open === null ? undefined : members[open]?.data?.species.name
  const loaded = page.length > 0

  const current = () => lookedAt(gaze.read(), members, page)
  const compare = () => {
    const [one, held] = [current(), gaze.read().pinned]
    if (one && held && one.id !== held.id) setBeside([held.id, one.id])
  }
  function hold() {
    const [one, held] = [current(), gaze.read().pinned]
    if (!one) return
    if (held && held.id !== one.id) return compare()
    audio.play('select')
    gaze.pin(held ? null : one)
  }
  function read() {
    const one = current()
    if (one && fit === 'narrow') gaze.open(one)
    else dossier.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus()
  }
  // Back to whoever was read, wherever it stands
  const toTile = () => {
    const one = current()
    const place = one ? team.indexOf(one.id) : -1
    const seen = roster.current?.querySelector<HTMLElement>('[data-seen="true"]') ?? stage.current?.querySelectorAll<HTMLElement>('[data-berth]')[place]
    ;(seen ?? roster.current?.querySelector<HTMLElement>('[data-testid="pick-tile"]'))?.focus({ preventScroll: true })
  }
  useShortcuts({
    c: { label: 'Hold one, then compare', run: hold },
    i: { label: 'Read on about this one', run: read },
    b: { label: 'Ways to win', run: () => setAsking('ideas') },
    g: { label: start.label, run: () => { if (blocked === null && !start.busy) start.run() } },
  }, { title: 'Choosing a team' })
  useBack(() => (dossier.current?.contains(document.activeElement) ? toTile() : false))
  // Keys begin at the first portrait of a sheet
  useEffect(() => {
    if (sheet && loaded && inputMode() === 'keys') roster.current?.querySelector<HTMLElement>('[data-testid="pick-tile"]')?.focus()
  }, [sheet, loaded, roster])

  const seek: Seek = (change) => {
    shelf.update(change)
    roster.current?.scrollIntoView?.({ block: 'nearest' })
  }
  const go = (small: boolean) => (
    <Button
      tone="red"
      weight={start.grave ? 'normal' : 'primary'}
      size={small ? undefined : 'big'}
      hint="g"
      disabled={blocked !== null}
      aria-disabled={Boolean(start.busy)}
      onClick={start.busy ? undefined : start.run}
      data-focus-first={(!sheet && (!small || fit === 'narrow')) || undefined}
      data-testid={small && fit !== 'narrow' ? 'dock-start' : start.testId ?? 'crew-start'}
    >
      {start.busy || start.label}
    </Button>
  )
  const looking = <Looking ref={dossier} page={page} onCompare={compare} onShut={() => { if (inputMode() === 'keys') toTile() }} />
  const together = <Together size={team.length} report={scouting.report} failed={scouting.failed} onSeek={(element) => seek({ element })} />
  const staged = !(sheet && fit === 'narrow')
  const docked = fit === 'narrow' || (fit === 'middle' && offstage)

  return (
    <CrewProvider value={model}>
      <div className="roost-crew" data-fit={fit} data-sheet={sheet}>
        <div className="roost-crew-side" data-reader={fit === 'wide' || undefined}>
          {staged && <Stage look={{ ...PLAIN, ...look }}>{tools}</Stage>}
          <div className="pixel night roost-crew-ready">
            <p className="roost-crew-hint"><b>{least === TEAM_SIZE ? `Exactly ${TEAM_SIZE}` : `Up to ${TEAM_SIZE}`}, no two of a kind.</b> {hint}</p>
            <Readiness onSeek={seek} />
            <div className="roost-crew-tools">
              <Button size="small" icon={strategyIcon('balanced')} hint="b" aria-haspopup="dialog" onClick={() => setAsking('ideas')} data-testid="open-ideas">Ideas</Button>
              <Button tone="dark" size="small" aria-disabled={suggestion.busy} onClick={() => void suggestion.suggest()} title="Fills the team with a good answer" data-testid="suggest-team">{suggestion.busy ? 'Looking...' : 'Quick pick'}</Button>
              {!rule && team.length > 0 && <Button tone="dark" size="small" icon={uiIcon('coinflip')} aria-haspopup="dialog" onClick={() => setAsking('trying')} data-testid="try-team">Try it out</Button>}
              {!docked && <UndoButton undo={undo} canUndo={canUndo} />}
            </div>
            <OwnShape />
            <Covers />
          </div>
          {children}
          {fit !== 'narrow' && (
            <div className="roost-crew-start">
              {blocked && <p role="status">{blocked}</p>}
              {go(false)}
            </div>
          )}
          {fit === 'wide' && together}
        </div>

        <div ref={roster} className="roost-crew-shelves">
          {leaving && <p className="lineup-question" role="status">Who takes the place of {leaving}?</p>}
          <Shelves shelf={shelf} team={team} compact renderTile={(creature, index) => <CrewTile creature={creature} first={sheet && index === 0} />} />
          {fit !== 'wide' && together}
        </div>
        {fit !== 'narrow' && looking}
        {docked && (
          <div className="roost-crew-dock">
            {fit === 'narrow' && looking}
            <Dock news={<Readiness onSeek={seek} blocked={blocked} brief />}>{go(true)}</Dock>
          </div>
        )}
      </div>
      {asking === 'ideas' && <IdeasSheet outlook={outlook} onClose={() => setAsking(null)} />}
      {asking === 'trying' && <DryRunSheet name="Your team" ids={team} foes={foes} onClose={() => setAsking(null)} />}
      {beside && (
        <CompareSheet
          first={beside}
          onClose={() => setBeside(null)}
          acts={(creature) => {
            const { label, run, obstacle } = planFor(model, creature)
            return <Button size="small" weight={team.includes(creature.id) ? 'normal' : 'primary'} disabled={obstacle !== undefined} onClick={() => { run(); setBeside(null) }} data-testid={`compare-pick-${creature.id}`}>{label}</Button>
          }}
        />
      )}
    </CrewProvider>
  )
}

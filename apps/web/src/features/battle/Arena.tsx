import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { BattleAction, BattleView } from '@hollowtide/contracts'
import { useAppSelector } from '../../app/store'
import { BossHud } from './boss/hud/BossHud'
import { SleeperSheet } from './boss/hud/SleeperSheet'
import { showOf } from './boss/registry'
import { guardsNow } from './boss/tell'
import { CommandDeck } from './deck/CommandDeck'
import type { Gate } from './deck/gate'
import { useDeck } from './deck/useDeck'
import type { Frame } from './frame'
import { BossStrip, OmenBanner } from './hud/BossStrip'
import { Chips } from './hud/Chips'
import { Corner } from './hud/Corner'
import { EnemyMomentum } from './hud/EnemyMomentum'
import { Summons } from './hud/Summons'
import { TurnRope } from './hud/TurnRope'
import { useHelm, type SendLead } from './mate/useHelm'
import { BossSheet } from './sheets/BossSheet'
import { ForfeitSheet } from './sheets/ForfeitSheet'
import { HelpSheet } from './sheets/HelpSheet'
import { MenuSheet } from './sheets/MenuSheet'
import { SightSheet } from './sheets/SightSheet'
import { Pace, paceOf } from './pace'
import { Stage } from './stage/Stage'
import { useStageSize } from './stage/useStageSize'
import { useBattleKeys } from './useBattleKeys'
import { VowSeal } from './vow/VowSeal'
import type { Sheets } from './useSheets'
import './battle.css'
import './hud/hud.css'
import './sheets/sheets.css'

// A lesson that leads through the fight
export interface Lead {
  // Null while every move is free
  gate: Gate | null
  speaks: boolean
  strip: ReactNode
}

interface Props {
  battle: BattleView
  frame?: Frame
  sheets?: Sheets
  log: string[]
  busy: boolean
  playing?: boolean
  status?: ReactNode
  versus?: ReactNode
  waiting?: string
  roundLimit?: number
  lead?: Lead | null
  act: (action: BattleAction) => void
  // Lets the first mate play one move
  sendLead?: SendLead
  forfeit: () => void
  skipAhead?: () => void
}

type Sheet = 'menu' | 'help' | 'forfeit' | 'boss' | null

export function Arena({ battle, frame, sheets, log, busy, playing = false, status, versus, waiting = 'Hold fast...', roundLimit, lead = null, act, sendLead, forfeit, skipAhead }: Props) {
  const [sightId, setSightId] = useState<string | null>(null)
  const [sheet, setSheet] = useState<Sheet>(null)
  const wantsOut = useRef(false)
  const speed = useAppSelector((state) => state.settings.battleSpeed)
  const stage = useStageSize()
  const root = useRef<HTMLElement>(null)
  const helm = useHelm({ battle, busy, paused: sheet !== null || sightId !== null, send: sendLead })
  const deck = useDeck({ root, battle, busy: busy || Boolean(lead?.speaks), playing, gate: lead?.gate, helm, act, skipAhead, onSight: setSightId })
  useBattleKeys({ deck, onMenu: () => setSheet('menu'), onSight: setSightId })
  const sighted = battle.units.find((unit) => unit.id === sightId)
  const close = () => setSheet(null)
  // The mate may be in the middle of a move
  const held = busy && !helm?.on

  useEffect(() => {
    if (busy || !wantsOut.current) return
    wantsOut.current = false
    forfeit()
  }, [busy, forfeit])
  // Also before it has any pictures
  const sleeper = battle.boss?.sleeper

  return (
    <>
      <main className="battle" data-speed={speed} data-boss={Boolean(battle.boss)} data-sleeper={showOf(battle)?.id} data-own-arrows="" data-guide-wait={busy || undefined} data-guard-now={(sleeper && deck.live && guardsNow(battle)) || undefined} data-testid="screen-battle" ref={root}>
        <h1 className="sr-only">Battle</h1>
        <header className="hud" data-hud onClick={(event) => event.detail > 0 && deck.refocus()}>
          <Chips battle={battle} roundLimit={roundLimit} />
          <TurnRope battle={battle} />
          <div className="hud-side">
            <Corner busy={held} onForfeit={() => setSheet('forfeit')} onMenu={() => setSheet('menu')} />
            <EnemyMomentum value={battle.momentum[1]} resolve={battle.rivalResolve} />
            <Summons battle={battle} side={1} />
          </div>
          <Summons battle={battle} side={0} />
          {versus}
          {sleeper && <BossHud battle={battle} aiming={deck.aiming} onOpen={() => setSheet('boss')} onPress={deck.press} />}
          {(battle.vow || (battle.boss && !sleeper)) && (
            <div className="boss-corner">
              {battle.vow && <VowSeal vow={battle.vow} />}
              {battle.boss && !sleeper && <BossStrip boss={battle.boss} onOpen={() => setSheet('boss')} />}
              {!sleeper && <OmenBanner battle={battle} onOpen={() => setSheet('boss')} />}
            </div>
          )}
        </header>

        <Pace value={paceOf(speed)}>
          <Stage
            battle={battle}
            frame={frame}
            stage={stage}
            sheets={sheets}
            aiming={deck.aiming}
            lookedAt={deck.look?.id ?? null}
            onPress={deck.press}
            onHold={(unit) => setSightId(unit.id)}
            onPoint={deck.pointAt}
            onLeave={deck.unlook}
            onField={() => playing && skipAhead?.()}
          />
        </Pace>

        {lead?.strip}
        <CommandDeck inert={lead?.speaks} battle={battle} deck={deck} playing={playing} message={log.at(-1) ?? ''} waiting={waiting} status={status} helm={helm} onSkip={skipAhead} />
        <div className="sr-only" role="log" aria-live="polite" data-testid="battle-log">
          {log.map((line, index) => <p key={index}>{line}</p>)}
        </div>
      </main>

      {/* Outside, so the arrows work in them */}
      {sighted && <SightSheet unit={sighted} onClose={() => setSightId(null)} />}
      {sheet === 'menu' && <MenuSheet log={log} bonuses={battle.teamBonuses} busy={held} onHelp={() => setSheet('help')} onForfeit={() => setSheet('forfeit')} onClose={close} />}
      {sheet === 'help' && <HelpSheet mode={battle.mode} onClose={close} />}
      {sheet === 'boss' && sleeper && <SleeperSheet battle={battle} onClose={close} />}
      {sheet === 'boss' && battle.boss && !sleeper && <BossSheet boss={battle.boss} onClose={close} />}
      {sheet === 'forfeit' && (
        <ForfeitSheet
          mode={battle.mode}
          onClose={close}
          onConfirm={() => {
            close()
            helm?.release()
            if (helm && busy) wantsOut.current = true
            else forfeit()
          }}
        />
      )}
    </>
  )
}

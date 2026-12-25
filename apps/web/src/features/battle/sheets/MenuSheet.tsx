import { useEffect, useRef } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/store'
import { menuIcon, uiIcon } from '../../../lib/art'
import { Button } from '../../../ui/Button'
import { Modal } from '../../../ui/Modal'
import { SegmentedControl } from '../../../ui/SegmentedControl'
import { settingsChanged } from '../../settings/settingsSlice'
import { SPEEDS } from '../hud/speeds'
import { TeamBonuses } from '../hud/TeamBonuses'

interface Props {
  log: string[]
  bonuses: string[]
  busy: boolean
  onHelp: () => void
  onForfeit: () => void
  onClose: () => void
}

export function MenuSheet({ log, bonuses, busy, onHelp, onForfeit, onClose }: Props) {
  const speed = useAppSelector((state) => state.settings.battleSpeed)
  const dispatch = useAppDispatch()
  const lines = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (lines.current) lines.current.scrollTop = lines.current.scrollHeight
  }, [log.length])
  return (
    <Modal title="Battle menu" onClose={onClose} testId="battle-menu-sheet">
      <SegmentedControl
        label="Animation speed"
        options={SPEEDS.map((value) => ({ value, label: value === 'skip' ? 'Skip' : value }))}
        value={speed}
        onChange={(battleSpeed) => dispatch(settingsChanged({ battleSpeed }))}
      />
      {bonuses.length > 0 && (
        <>
          <h3>Your team</h3>
          <p className="menu-bonuses"><TeamBonuses labels={bonuses} /></p>
        </>
      )}
      <h3>What happened</h3>
      <div className="menu-log" ref={lines} tabIndex={0} role="group" aria-label="Battle log">
        {log.length ? log.map((line, index) => <p key={index}>{line}</p>) : <p className="muted">Nothing yet.</p>}
      </div>
      <div className="menu-row">
        <Button tone="blue" icon={menuIcon('help')} onClick={onHelp}>How to battle</Button>
        <Button tone="red" icon={uiIcon('flag')} disabled={busy} onClick={onForfeit}>Forfeit</Button>
      </div>
    </Modal>
  )
}

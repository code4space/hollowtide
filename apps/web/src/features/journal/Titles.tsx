import { useState } from 'react'
import type { JournalView, PlayerView } from '@hollowtide/contracts'
import { useGetPlayerQuery, useSetTitleMutation } from '../../api/endpoints'
import { useShortcuts } from '../../input'
import { uiIcon } from '../../lib/art'
import { recordWords } from '../../lib/counted'
import { KeyHint } from '../../ui/KeyCap'
import { Modal } from '../../ui/Modal'
import { ErrorAlert } from '../../ui/states'

function TitleSheet({ journal, player, onClose }: { journal: JournalView; player: PlayerView | undefined; onClose: () => void }) {
  const [setTitle, saving] = useSetTitleMutation()
  const { titles, titleId, goals } = journal
  const locked = goals.filter((goal) => goal.titleReward && goal.state !== 'claimed' && !titles.some(({ name }) => name === goal.titleReward))

  return (
    <Modal title="Wear a title" onClose={onClose} testId="title-sheet">
      {player && <p><strong>{player.username}</strong>, level {player.trainerLevel}. {recordWords(player.record)}.</p>}
      <ErrorAlert error={saving.error} />
      <fieldset className="title-ribbons">
        <legend className="type-label">{titles.length ? 'Yours to wear' : 'No titles earned yet.'}</legend>
        {[{ id: null, name: 'No title' }, ...titles].map(({ id, name }) => (
          <label key={name} className="title-ribbon" data-bare={id === null}>
            <input
              type="radio"
              name="title"
              checked={titleId === id}
              data-focus-first={titleId === id || undefined}
              onChange={() => { if (!saving.isLoading) void setTitle(id) }}
              data-testid={`title-${id ?? 'none'}`}
            />
            <span>{name}</span>
          </label>
        ))}
      </fieldset>
      {locked.length > 0 && (
        <ul className="title-ribbons" aria-label="Still to earn">
          {locked.map((goal) => (
            <li key={goal.id} className="title-locked">
              <img src={uiIcon('lock')} alt="Locked" width={24} height={24} />
              <span><strong>{goal.titleReward}</strong> Finish "{goal.title}"</span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}

export function Signature({ journal }: { journal: JournalView }) {
  const player = useGetPlayerQuery().data
  const [open, setOpen] = useState(false)
  const worn = journal.titles.find(({ id }) => id === journal.titleId)?.name
  useShortcuts({ t: { label: 'Choose a title', run: () => setOpen(true) } }, { title: 'Journal' })

  return (
    <div className="log-owner">
      <p>Log of <strong>{player?.username}</strong></p>
      <button type="button" className="log-worn" onClick={() => setOpen(true)} aria-keyshortcuts="t" data-testid="change-title">
        {worn ? <span data-testid="worn-title">{worn}</span> : <span>Choose a title</span>}
        <span className="sr-only"> Titles</span>
        <KeyHint name="t" />
      </button>
      {open && <TitleSheet journal={journal} player={player} onClose={() => setOpen(false)} />}
    </div>
  )
}

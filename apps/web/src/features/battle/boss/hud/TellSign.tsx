import type { BattleView } from '@hollowtide/contracts'
import { iconOf, sleeperIcon, uiIcon } from '../../../../lib/art'
import { showOf } from '../registry'
import { tellOf, type Tell } from '../tell'
import { Gauge } from './Gauge'

const NOW = '!'
function when({ turns, rounds }: Pick<Tell, 'turns' | 'rounds'>) {
  if (rounds !== null) return rounds <= 1 ? { count: NOW, word: 'this round' } : { count: `${rounds}`, word: 'rounds' }
  if (turns === null) return { count: NOW, word: 'soon' }
  return turns <= 1 ? { count: NOW, word: 'is next' } : { count: `${turns}`, word: 'turns' }
}

// What is coming, on whom, when, and what helps
export function TellSign({ battle, onOpen }: { battle: BattleView; onOpen: () => void }) {
  const tell = battle.winner === null ? tellOf(battle) : null
  if (!tell) return null
  const { id, name, answer, text, target, progress } = tell
  const { count, word } = when(tell)
  const art = showOf(battle)?.tells[id]
  return (
    <div key={`${name} ${target?.id}`} className="tell-sign" role="status" data-soon={count === NOW} onClick={onOpen} data-testid="tell-sign">
      <img className="tell-icon" src={sleeperIcon(art?.picture ?? 'clock')} alt="" width={48} height={48} />
      <div className="tell-words">
        <p className="tell-name">
          <strong>{name}</strong>
          <span className="tell-aim">
            {target ? <><img src={iconOf(target.sprite)} alt="" width={24} height={24} />on {target.name}</> : <><img src={uiIcon('target')} alt="" width={24} height={24} />on everybody</>}
          </span>
        </p>
        <p className="tell-answer">{answer || text}</p>
        {progress && <Gauge gauge={progress} />}
      </div>
      <p className="tell-count" aria-label={count === NOW ? word : `in ${count} ${word}`}><b>{count}</b><small>{word}</small></p>
    </div>
  )
}

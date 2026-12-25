import type { DuelEnding, DuelView } from '@hollowtide/contracts'

const REASONS: Record<DuelEnding, (won: boolean, rival: string) => string | null> = {
  battle: () => null,
  forfeit: (won, rival) => (won ? `${rival} gave up.` : 'You gave up.'),
  timeout: (won, rival) => (won ? `${rival} let the clock run out three times.` : 'Your clock ran out three times.'),
  left: (won, rival) => (won ? `${rival} left and did not return in time.` : 'You were away for too long.'),
  void: () => 'You both lost the connection, so this duel counts for nobody.',
}

export function DuelVerdict({ duel }: { duel: DuelView }) {
  const { kind, counted, battle, you, opponent, result } = duel
  if (!result) return null
  const { ending, ratingChange } = result
  const reason = REASONS[ending](battle.winner === 0, opponent.username)
  return (
    <div className="stack" data-testid="duel-verdict">
      <p>{kind === 'ranked' ? 'Ranked' : 'Friendly'} duel against <strong>{opponent.username}</strong>. {reason}</p>
      {ending !== 'void' && kind === 'ranked' && counted && (
        <p className="rating-change" data-up={ratingChange >= 0} data-testid="rating-change">
          Rating <span className="num">{you.rating}</span> <b className="num">{ratingChange >= 0 ? `+${ratingChange}` : ratingChange}</b>
        </p>
      )}
      {ending !== 'void' && kind === 'ranked' && !counted && <p className="muted">You already met today, so rating and prizes stay as they are.</p>}
      {kind === 'friendly' && <p className="muted">Friendly duels move no rating and pay no prizes.</p>}
      {ending !== 'void' && counted && battle.rewards && !Object.keys(battle.rewards.balances).length && <p className="muted">No prize this time.</p>}
    </div>
  )
}

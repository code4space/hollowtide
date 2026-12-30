import { formatCountdown, useNow } from '../journal/time'

export const Countdown = ({ endsAt }: { endsAt: string }) => <span className="bond-countdown">New ones in {formatCountdown(endsAt, useNow())}</span>

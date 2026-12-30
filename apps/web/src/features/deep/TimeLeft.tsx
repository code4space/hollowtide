import { formatCountdown, useNow } from '../journal/time'

export const TimeLeft = ({ endsAt }: { endsAt: string }) => <>{formatCountdown(endsAt, useNow(30_000))} left</>

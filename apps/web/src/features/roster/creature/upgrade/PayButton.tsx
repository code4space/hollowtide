import { Button } from '../../../../ui/Button'
import { isShort, type Cost } from './costs'
import { usePayment } from './usePayment'

interface Props { costs: readonly Cost[]; label: string; onPay: () => Promise<unknown>; testId: string }

// The one button that spends something. It stays reachable when there is too little
export function PayButton({ costs, label, onPay, testId }: Props) {
  const short = isShort(costs)
  const { busy, press } = usePayment(onPay, !short)
  return (
    <Button weight={short ? undefined : 'primary'} aria-disabled={busy || short || undefined} {...press} data-testid={testId}>
      {short ? 'Not enough yet' : label}
    </Button>
  )
}

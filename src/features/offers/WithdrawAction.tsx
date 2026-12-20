import { useWithdrawOffer } from '../../api/queries/offers.ts'
import type { Offer } from '../../api/types.ts'
import { formatMoney } from '../../lib/money.ts'
import { ConfirmAction } from '../../ui/ConfirmAction.tsx'

type WithdrawActionProps = {
  offer: Offer
  onProblem: (message: string | undefined) => void
  /** The element that tells this offer from others on the page. */
  describedBy?: string
}

export function WithdrawAction({ offer, onProblem, describedBy }: WithdrawActionProps) {
  const withdraw = useWithdrawOffer()
  return (
    <ConfirmAction
      label="Withdraw offer"
      aria-describedby={describedBy}
      title="Withdraw this offer?"
      confirmLabel="Withdraw offer"
      run={() => withdraw.mutateAsync(offer.id)}
      onProblem={onProblem}
    >
      <p>
        Your offer of {formatMoney(offer.price_minor)} will be closed. You can make a new one while
        the listing is open.
      </p>
    </ConfirmAction>
  )
}

import { AlertCircle, CheckCircle2, LoaderCircle, Wallet } from 'lucide-react'
import type { Share } from '../../types'
import { formatCurrency } from '../../utils/currency'

interface ShareRowProps {
  share: Share
  memberName: string
  isPaying: boolean
  error?: string
  onPay: () => void
}

export default function ShareRow({ share, memberName, isPaying, error, onPay }: ShareRowProps) {
  const isPaid = share.paidAt !== null

  function handlePayment() {
    if (isPaid || isPaying) return

    const confirmed = window.confirm(
      `Mark ${memberName}'s share of ${formatCurrency(share.amountCents)} as paid?`,
    )

    if (confirmed) {
      onPay()
    }
  }

  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Member details */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {/* Avatar */}
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700">
            {memberName.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0">
            {/* Member name */}
            <p className="truncate text-sm font-semibold text-slate-700">{memberName}</p>

            {/* Share amount */}
            <p className="mt-0.5 text-sm font-medium text-slate-500">
              {formatCurrency(share.amountCents)}
            </p>
          </div>
        </div>

        {/* Payment status */}
        {isPaid ? (
          <div className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700">
            <CheckCircle2 size={16} />
            Paid
          </div>
        ) : (
          <button
            type="button"
            disabled={isPaying}
            onClick={handlePayment}
            aria-label={`Mark ${memberName}'s share as paid`}
            aria-busy={isPaying}
            className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPaying ? <LoaderCircle size={15} className="animate-spin" /> : <Wallet size={15} />}

            {isPaying ? 'Processing...' : error ? 'Retry' : 'Mark as Paid'}
          </button>
        )}
      </div>

      {/* Payment date */}
      {isPaid && share.paidAt && (
        <p className="mt-2 pl-13 text-xs text-slate-400">
          Paid on{' '}
          {new Date(share.paidAt).toLocaleDateString('en-US', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </p>
      )}

      {/* Payment error */}
      {!isPaid && error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-600"
        >
          <AlertCircle size={16} className="shrink-0" />

          <p>{error}</p>
        </div>
      )}
    </div>
  )
}

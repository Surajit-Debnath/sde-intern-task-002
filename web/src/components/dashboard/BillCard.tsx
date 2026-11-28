import { CheckCircle2, Clock, ReceiptText, Users } from 'lucide-react'
import type { Bill, Member } from '../../types'
import { formatCurrency } from '../../utils/currency'
import ShareRow from './ShareRow'

interface BillCardProps {
  bill: Bill
  members: Member[]
  isPaying: (shareId: string) => boolean
  getPaymentError: (shareId: string) => string
  onPay: (billId: string, shareId: string) => void
}

export default function BillCard({
  bill,
  members,
  isPaying,
  getPaymentError,
  onPay,
}: BillCardProps) {
  // Map member IDs to names
  const memberMap = new Map(members.map((member) => [member.id, member.name]))

  // Calculate payment statistics
  const totalShares = bill.shares.length

  const paidShares = bill.shares.filter((share) => share.paidAt !== null)

  const paidCount = paidShares.length

  const paidAmount = paidShares.reduce((total, share) => total + share.amountCents, 0)

  const outstandingAmount = bill.shares
    .filter((share) => share.paidAt === null)
    .reduce((total, share) => total + share.amountCents, 0)

  const progress = totalShares > 0 ? Math.round((paidCount / totalShares) * 100) : 0

  const isFullyPaid = totalShares > 0 && paidCount === totalShares

  const isPartiallyPaid = paidCount > 0 && !isFullyPaid

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Bill header */}
      <div className="flex items-start gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          <ReceiptText size={24} />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="wrap-break-words text-lg font-bold text-slate-900">{bill.title}</h3>

          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
            <Users size={14} />
            {totalShares} {totalShares === 1 ? 'member share' : 'member shares'}
          </p>
        </div>

        {/* Total bill amount */}
        <div className="shrink-0 text-right">
          <p className="text-lg font-bold text-slate-900">{formatCurrency(bill.totalCents)}</p>

          {/* Payment status */}
          <div className="mt-2 flex justify-end">
            {isFullyPaid ? (
              <span className="flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700">
                <CheckCircle2 size={13} />
                Fully Paid
              </span>
            ) : isPartiallyPaid ? (
              <span className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                <Clock size={13} />
                Partially Paid
              </span>
            ) : (
              <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                <Clock size={13} />
                Unpaid
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="my-5 border-t border-slate-100" />

      {/* Financial summary */}
      <div className="grid grid-cols-2 gap-3">
        {/* Paid amount */}
        <div className="rounded-xl border border-primary-100 bg-primary-50 p-4">
          <p className="text-xs font-medium text-primary-700">Paid Amount</p>

          <p className="mt-2 text-xl font-bold text-primary-700">{formatCurrency(paidAmount)}</p>
        </div>

        {/* Outstanding amount */}
        <div className="rounded-xl border border-orange-100 bg-orange-50 p-4">
          <p className="text-xs font-medium text-orange-700">Outstanding</p>

          <p className="mt-2 text-xl font-bold text-orange-700">
            {formatCurrency(outstandingAmount)}
          </p>
        </div>
      </div>

      {/* Payment progress */}
      <section className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-slate-700">Payment Progress</h4>

          <span className="text-sm font-semibold text-primary-700">{progress}%</span>
        </div>

        {/* Progress bar */}
        <div
          role="progressbar"
          aria-label="Member payment progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="h-2.5 overflow-hidden rounded-full bg-slate-100"
        >
          <div
            className="h-full rounded-full bg-primary-500 transition-all duration-500"
            style={{
              width: `${progress}%`,
            }}
          />
        </div>

        <p className="mt-2 text-xs text-slate-500">
          {paidCount} of {totalShares} member shares paid
        </p>
      </section>

      <div className="my-5 border-t border-slate-100" />

      {/* Member shares */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          <Users size={17} className="text-slate-500" />

          <h4 className="text-sm font-semibold text-slate-700">Member Shares</h4>
        </div>

        {bill.shares.length === 0 ? (
          <div className="rounded-xl bg-slate-50 p-5 text-center">
            <p className="text-sm text-slate-500">No member shares available</p>
          </div>
        ) : (
          <div className="space-y-3">
            {bill.shares.map((share) => (
              <ShareRow
                key={share.id}
                share={share}
                memberName={memberMap.get(share.memberId) ?? 'Unknown member'}
                isPaying={isPaying(share.id)}
                error={getPaymentError(share.id)}
                onPay={() => onPay(bill.id, share.id)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Fully paid message */}
      {isFullyPaid && (
        <div
          role="status"
          className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-primary-50 p-3 text-sm font-medium text-primary-700"
        >
          <CheckCircle2 size={18} />
          All shares have been settled.
        </div>
      )}
    </article>
  )
}

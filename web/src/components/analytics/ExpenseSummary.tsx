import { CheckCircle2, Clock, ReceiptText, Wallet } from 'lucide-react'
import type { calculateHomeAnalytics } from '../../utils/analytics'
import { formatCurrency } from '../../utils/currency'

interface ExpenseSummaryProps {
  analytics: ReturnType<typeof calculateHomeAnalytics>
}

export default function ExpenseSummary({ analytics }: ExpenseSummaryProps) {
  const {
    totalExpenses,
    totalPaid,
    totalOutstanding,
    totalBills,
    fullyPaidBills,
    unsettledBills,
    settlementPercentage,
  } = analytics

  const summaryCards = [
    {
      title: 'Total Expenses',
      value: formatCurrency(totalExpenses),
      description: `Across ${totalBills} ${totalBills === 1 ? 'bill' : 'bills'}`,
      icon: Wallet,
      iconStyle: 'bg-blue-100 text-blue-600',
    },
    {
      title: 'Total Paid',
      value: formatCurrency(totalPaid),
      description: `${settlementPercentage}% of total expenses`,
      icon: CheckCircle2,
      iconStyle: 'bg-emerald-100 text-emerald-600',
    },
    {
      title: 'Outstanding',
      value: formatCurrency(totalOutstanding),
      description: 'Remaining to be paid',
      icon: Clock,
      iconStyle: 'bg-orange-100 text-orange-600',
    },
    {
      title: 'Total Bills',
      value: totalBills.toString(),
      description: `${fullyPaidBills} settled · ${unsettledBills} unsettled`,
      icon: ReceiptText,
      iconStyle: 'bg-purple-100 text-purple-600',
    },
  ]

  const progress = Math.min(100, Math.max(0, settlementPercentage))

  return (
    <section className="space-y-5">
      {/* Section heading */}
      <div>
        <h3 className="text-lg font-bold text-slate-900">Expense Overview</h3>

        <p className="mt-1 text-sm text-slate-500">Track your household's financial activity</p>
      </div>

      {/* Financial summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {summaryCards.map((card) => {
          const Icon = card.icon

          return (
            <article
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div
                className={`mb-4 flex size-12 items-center justify-center rounded-xl ${card.iconStyle}`}
              >
                <Icon size={24} aria-hidden="true" />
              </div>

              <p className="text-sm font-medium text-slate-500">{card.title}</p>

              <p className="mt-2 wrap-break-words text-2xl font-bold tracking-tight text-slate-900">
                {card.value}
              </p>

              <p className="mt-2 text-xs text-slate-500">{card.description}</p>
            </article>
          )
        })}
      </div>

      {/* Settlement progress */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-slate-700">Overall Settlement Progress</h4>

          <span className="text-xl font-bold text-primary-600">{progress}%</span>
        </div>

        {/* Accessible progress bar */}
        <progress
          aria-label="Overall settlement progress"
          value={progress}
          max={100}
          className="block h-3 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-slate-100 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary-500 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary-500"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-primary-600">
            {formatCurrency(totalPaid)} settled
          </span>

          <span className="text-xs font-medium text-slate-500">
            {formatCurrency(totalOutstanding)} remaining
          </span>
        </div>

        {/* Empty state */}
        {totalBills === 0 && (
          <p className="mt-4 rounded-lg bg-slate-50 p-3 text-center text-xs text-slate-500">
            Add your first bill to start tracking expenses.
          </p>
        )}

        {/* Fully settled state */}
        {totalBills > 0 && unsettledBills === 0 && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl bg-primary-50 p-3 text-sm font-medium text-primary-700"
          >
            <CheckCircle2 size={18} className="shrink-0" />
            All bills have been successfully settled.
          </div>
        )}
      </div>
    </section>
  )
}

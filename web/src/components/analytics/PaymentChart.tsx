import { ChartPie, ReceiptText } from 'lucide-react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { calculateHomeAnalytics } from '../../utils/analytics'
import { formatCurrency } from '../../utils/currency'

interface PaymentChartProps {
  analytics: ReturnType<typeof calculateHomeAnalytics>
}

const COLORS = {
  paid: '#10b981',
  outstanding: '#f59e0b',
}

export default function PaymentChart({ analytics }: PaymentChartProps) {
  const { totalPaid, totalOutstanding, totalExpenses, settlementPercentage } = analytics

  const total = totalPaid + totalOutstanding

  const chartData = [
    {
      name: 'Paid',
      value: totalPaid,
      color: COLORS.paid,
    },
    {
      name: 'Outstanding',
      value: totalOutstanding,
      color: COLORS.outstanding,
    },
  ].filter((item) => item.value > 0)

  const paidPercentage = Math.min(100, Math.max(0, settlementPercentage))

  const outstandingPercentage = total > 0 ? 100 - paidPercentage : 0

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Section header */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Payment Distribution</h3>

          <p className="mt-1 text-sm text-slate-500">Paid versus outstanding expenses</p>
        </div>

        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          <ChartPie size={23} aria-hidden="true" />
        </div>
      </div>

      {total === 0 ? (
        /* Empty state */
        <div className="flex min-h-64 flex-col items-center justify-center rounded-xl bg-slate-50 p-6 text-center">
          <ReceiptText size={42} className="mb-3 text-slate-300" />

          <h4 className="font-semibold text-slate-700">No payment data yet</h4>

          <p className="mt-2 text-sm text-slate-500">
            Add a bill to visualize your household payment distribution.
          </p>
        </div>
      ) : (
        /* Donut chart */
        <div
          className="relative h-64 w-full min-w-0"
          role="img"
          aria-label={`Payment distribution: ${formatCurrency(totalPaid)} paid and ${formatCurrency(totalOutstanding)} outstanding`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="65%"
                outerRadius="90%"
                paddingAngle={chartData.length > 1 ? 3 : 0}
                stroke="none"
                startAngle={90}
                endAngle={-270}
                animationDuration={600}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>

              <Tooltip
                formatter={(value) => {
                  if (typeof value !== 'number') {
                    return '—'
                  }

                  return formatCurrency(value)
                }}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  fontSize: '13px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          {/* Center label */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-bold tracking-tight text-slate-900">
              {paidPercentage}%
            </span>

            <span className="mt-1 text-sm font-medium text-slate-500">Settled</span>

            <span className="mt-1 text-xs text-slate-400">
              {formatCurrency(totalExpenses)} total
            </span>
          </div>
        </div>
      )}

      {/* Payment summary */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Paid amount */}
        <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-emerald-500" />

            <span className="text-sm font-medium text-emerald-700">Total Paid</span>
          </div>

          <p className="wrap-break-words text-xl font-bold text-emerald-700">
            {formatCurrency(totalPaid)}
          </p>

          <p className="mt-1 text-xs text-emerald-600">{paidPercentage}% of expenses</p>
        </div>

        {/* Outstanding amount */}
        <div className="rounded-xl border border-orange-100 bg-orange-50 p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-amber-500" />

            <span className="text-sm font-medium text-orange-700">Outstanding</span>
          </div>

          <p className="wrap-break-words text-xl font-bold text-orange-700">
            {formatCurrency(totalOutstanding)}
          </p>

          <p className="mt-1 text-xs text-orange-600">{outstandingPercentage}% of expenses</p>
        </div>
      </div>
    </section>
  )
}

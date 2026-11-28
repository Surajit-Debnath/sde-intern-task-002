import { ChartBar, ReceiptText, TrendingUp } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { calculateHomeAnalytics } from '../../utils/analytics'
import { formatCurrency } from '../../utils/currency'

interface ExpenseBreakdownProps {
  analytics: ReturnType<typeof calculateHomeAnalytics>
}

const COLORS = [
  '#10b981',
  '#3b82f6',
  '#8b5cf6',
  '#f59e0b',
  '#06b6d4',
  '#ec4899',
  '#6366f1',
  '#f97316',
]

export default function ExpenseBreakdown({ analytics }: ExpenseBreakdownProps) {
  const { expenseBreakdown, totalExpenses } = analytics

  // Sort bills from highest to lowest expense
  const sortedExpenses = [...expenseBreakdown].sort((a, b) => b.amountCents - a.amountCents)

  // Prepare chart data
  const chartData = sortedExpenses.map((expense, index) => ({
    billId: expense.billId,
    title: expense.title,
    amount: expense.amountCents,
    fill: COLORS[index % COLORS.length] ?? '#10b981',
  }))

  // Dynamically calculate chart height
  const chartHeight = Math.max(240, sortedExpenses.length * 50 + 50)

  const highestExpense = sortedExpenses[0]

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Section header */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Expense Breakdown</h3>

          <p className="mt-1 text-sm text-slate-500">Understand where your money goes</p>
        </div>

        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          <ChartBar size={23} aria-hidden="true" />
        </div>
      </div>

      {sortedExpenses.length === 0 ? (
        /* Empty state */
        <div className="flex min-h-64 flex-col items-center justify-center rounded-xl bg-slate-50 p-6 text-center">
          <ReceiptText size={42} className="mb-3 text-slate-300" />

          <h4 className="font-semibold text-slate-700">No expenses recorded</h4>

          <p className="mt-2 text-sm text-slate-500">
            Create your first bill to visualize your household expenses.
          </p>
        </div>
      ) : (
        <>
          {/* Total expense summary */}
          <div className="mb-5 rounded-xl border border-primary-100 bg-primary-50 p-4">
            <p className="text-sm font-medium text-primary-700">Total Household Expenses</p>

            <p className="mt-2 wrap-break-words text-3xl font-bold text-primary-700">
              {formatCurrency(totalExpenses)}
            </p>

            <p className="mt-1 text-xs text-primary-600">
              Across {sortedExpenses.length} {sortedExpenses.length === 1 ? 'bill' : 'bills'}
            </p>
          </div>

          {/* Expense chart */}
          <div className="max-h-96 overflow-y-auto">
            <div className="w-full min-w-0" style={{ height: chartHeight }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  barSize={25}
                  margin={{
                    top: 10,
                    right: 20,
                    bottom: 10,
                    left: 5,
                  }}
                >
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" horizontal={false} />

                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tickFormatter={(value: number) => formatCurrency(value)}
                    tick={{
                      fontSize: 11,
                      fill: '#64748b',
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    type="category"
                    dataKey="title"
                    width={90}
                    interval={0}
                    tickFormatter={(value: string) =>
                      value.length > 12 ? `${value.slice(0, 12)}…` : value
                    }
                    tick={{
                      fontSize: 12,
                      fill: '#475569',
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    formatter={(value) => (typeof value === 'number' ? formatCurrency(value) : '—')}
                    cursor={{
                      fill: '#f8fafc',
                    }}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '13px',
                    }}
                  />

                  <Bar
                    dataKey="amount"
                    name="Expense"
                    fill="#10b981"
                    radius={[0, 6, 6, 0]}
                    animationDuration={600}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Highest expense insight */}
          {highestExpense && totalExpenses > 0 && (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
              <TrendingUp size={20} className="shrink-0 text-blue-600" />

              <div className="min-w-0">
                <p className="text-sm font-semibold text-blue-700">Highest Expense</p>

                <p className="mt-1 wrap-break-words text-xs leading-relaxed text-blue-600">
                  <strong>{highestExpense.title}</strong> accounts for{' '}
                  {((highestExpense.amountCents / totalExpenses) * 100).toFixed(1)}% of your total
                  household expenses.
                </p>
              </div>
            </div>
          )}

          {/* Detailed expense list */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h4 className="mb-4 text-sm font-semibold text-slate-700">Expense Details</h4>

            <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
              {sortedExpenses.map((expense, index) => {
                const percentage =
                  totalExpenses > 0 ? (expense.amountCents / totalExpenses) * 100 : 0

                const color = COLORS[index % COLORS.length] ?? '#10b981'

                return (
                  <article
                    key={expense.billId}
                    className="rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3">
                      {/* Expense icon */}
                      <div
                        className="flex size-10 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: `${color}18`,
                          color,
                        }}
                      >
                        <ReceiptText size={20} />
                      </div>

                      {/* Expense title */}
                      <div className="min-w-0 flex-1">
                        <p
                          title={expense.title}
                          className="truncate text-sm font-semibold text-slate-800"
                        >
                          {expense.title}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {percentage.toFixed(1)}% of total expenses
                        </p>
                      </div>

                      {/* Expense amount */}
                      <p className="shrink-0 text-sm font-bold text-slate-900">
                        {formatCurrency(expense.amountCents)}
                      </p>
                    </div>

                    {/* Percentage progress bar */}
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.max(0, percentage))}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </>
      )}
    </section>
  )
}

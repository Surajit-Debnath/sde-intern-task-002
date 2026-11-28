import { CheckCircle2, Users } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { calculateHomeAnalytics } from '../../utils/analytics'
import { formatCurrency } from '../../utils/currency'

interface MemberContributionProps {
  analytics: ReturnType<typeof calculateHomeAnalytics>
}

const avatarColors = [
  'bg-blue-100 text-blue-700',
  'bg-purple-100 text-purple-700',
  'bg-emerald-100 text-emerald-700',
  'bg-orange-100 text-orange-700',
  'bg-pink-100 text-pink-700',
]

export default function MemberContribution({ analytics }: MemberContributionProps) {
  const { memberContributions } = analytics

  // Sort members by their total allocated expenses
  const sortedMembers = [...memberContributions].sort((a, b) => b.totalCents - a.totalCents)

  const chartData = sortedMembers.map((member) => ({
    memberId: member.memberId,
    name: member.name,
    paid: member.paidCents,
    outstanding: member.outstandingCents,
  }))

  const hasExpenses = sortedMembers.some((member) => member.totalCents > 0)

  const chartHeight = Math.max(240, sortedMembers.length * 55 + 70)

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Section header */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Member Contributions</h3>

          <p className="mt-1 text-sm text-slate-500">
            Individual payment activity and outstanding balances
          </p>
        </div>

        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          <Users size={23} aria-hidden="true" />
        </div>
      </div>

      {sortedMembers.length === 0 ? (
        /* No members */
        <div className="rounded-xl bg-slate-50 p-8 text-center">
          <Users size={40} className="mx-auto mb-3 text-slate-300" />

          <h4 className="font-semibold text-slate-700">No members yet</h4>

          <p className="mt-2 text-sm text-slate-500">Add members to track their contributions.</p>
        </div>
      ) : (
        <>
          {/* Stacked bar chart */}
          {hasExpenses ? (
            <div className="max-h-96 overflow-y-auto">
              <div className="w-full min-w-0" style={{ height: chartHeight }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{
                      top: 10,
                      right: 20,
                      left: 5,
                      bottom: 10,
                    }}
                    barSize={24}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />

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
                      dataKey="name"
                      width={85}
                      tick={{
                        fontSize: 12,
                        fill: '#475569',
                      }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <Tooltip
                      formatter={(value) =>
                        typeof value === 'number' ? formatCurrency(value) : '—'
                      }
                      cursor={{
                        fill: '#f8fafc',
                      }}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '13px',
                      }}
                    />

                    <Legend
                      iconType="circle"
                      wrapperStyle={{
                        fontSize: '12px',
                      }}
                    />

                    <Bar
                      dataKey="paid"
                      name="Paid"
                      stackId="contribution"
                      fill="#10b981"
                      animationDuration={600}
                    />

                    <Bar
                      dataKey="outstanding"
                      name="Outstanding"
                      stackId="contribution"
                      fill="#f59e0b"
                      animationDuration={600}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-slate-50 p-6 text-center">
              <p className="text-sm text-slate-500">
                No expenses have been allocated yet. Create a bill to view member contributions.
              </p>
            </div>
          )}

          {/* Member details */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h4 className="mb-4 text-sm font-semibold text-slate-700">Member Payment Details</h4>

            <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
              {sortedMembers.map((member, index) => {
                const percentage =
                  member.totalCents > 0
                    ? Math.round((member.paidCents / member.totalCents) * 100)
                    : 0

                const progress = Math.min(100, Math.max(0, percentage))

                const isSettled = member.totalCents > 0 && member.outstandingCents === 0

                const avatarColor =
                  avatarColors[index % avatarColors.length] ?? 'bg-slate-100 text-slate-700'

                return (
                  <article
                    key={member.memberId}
                    className="rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50"
                  >
                    {/* Member information */}
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex size-10 shrink-0 items-center justify-center rounded-full font-semibold ${avatarColor}`}
                      >
                        {member.name.charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {member.name}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          Total share: {formatCurrency(member.totalCents)}
                        </p>
                      </div>

                      {isSettled ? (
                        <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 size={14} />
                          Settled
                        </span>
                      ) : (
                        <span className="shrink-0 text-lg font-bold text-primary-600">
                          {progress}%
                        </span>
                      )}
                    </div>

                    {/* Individual payment progress */}
                    <progress
                      aria-label={`${member.name}'s payment progress`}
                      value={progress}
                      max={100}
                      className="mt-4 block h-2 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-slate-100 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary-500 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary-500"
                    />

                    {/* Paid and outstanding amounts */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-emerald-600">
                        Paid: {formatCurrency(member.paidCents)}
                      </span>

                      <span className="text-xs font-medium text-orange-600">
                        Due: {formatCurrency(member.outstandingCents)}
                      </span>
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

import { ChartNoAxesCombined, Download, LayoutDashboard, ReceiptText, Users, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Bill, Member } from '../../types'
import { calculateHomeAnalytics } from '../../utils/analytics'
import ExpenseBreakdown from './ExpenseBreakdown'
import ExpenseSummary from './ExpenseSummary'
import ExportReport from './ExportReport'
import MemberContribution from './MemberContribution'
import PaymentChart from './PaymentChart'

interface AnalyticsDashboardProps {
  homeName: string
  bills: Bill[]
  members: Member[]
  onClose: () => void
}

type AnalyticsTab = 'overview' | 'members' | 'expenses' | 'export'

const tabs = [
  {
    id: 'overview',
    label: 'Overview',
    icon: LayoutDashboard,
  },
  {
    id: 'members',
    label: 'Members',
    icon: Users,
  },
  {
    id: 'expenses',
    label: 'Expenses',
    icon: ReceiptText,
  },
  {
    id: 'export',
    label: 'Export',
    icon: Download,
  },
] as const

export default function AnalyticsDashboard({
  homeName,
  bills,
  members,
  onClose,
}: AnalyticsDashboardProps) {
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('overview')

  const analytics = useMemo(() => calculateHomeAnalytics(bills, members), [bills, members])

  return (
    <div className="bg-slate-50">
      {/* Dashboard header */}
      <header className="border-b border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <ChartNoAxesCombined size={26} />
            </div>

            <div className="min-w-0">
              <h2 className="text-xl font-bold text-slate-900">Home Analytics</h2>

              <p className="mt-1 truncate text-sm text-slate-500">
                {homeName} · {members.length} {members.length === 1 ? 'member' : 'members'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close analytics dashboard"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={22} />
          </button>
        </div>
      </header>

      {/* Navigation */}
      <nav
        aria-label="Analytics sections"
        className="border-b border-slate-200 bg-white px-4 py-3 sm:px-6"
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id

            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-semibold transition sm:text-sm ${
                  isActive
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-primary-50 hover:text-primary-700'
                }`}
              >
                <Icon size={17} aria-hidden="true" />

                {tab.label}
              </button>
            )
          })}
        </div>
      </nav>

      {/* Active dashboard section */}
      <div className="space-y-5 p-4 sm:p-6">
        {activeTab === 'overview' && (
          <>
            <ExpenseSummary analytics={analytics} />

            <PaymentChart analytics={analytics} />
          </>
        )}

        {activeTab === 'members' && <MemberContribution analytics={analytics} />}

        {activeTab === 'expenses' && <ExpenseBreakdown analytics={analytics} />}

        {activeTab === 'export' && (
          <ExportReport homeName={homeName} bills={bills} members={members} />
        )}
      </div>

      {/* Dashboard footer */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white p-5 sm:p-6">
        <p className="text-xs text-slate-400">SplitShare · Household Expense Analytics</p>

        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
        >
          Close
        </button>
      </footer>
    </div>
  )
}

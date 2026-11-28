import { ReceiptText, Search, SearchX, X } from 'lucide-react'
import { useState } from 'react'
import type { Bill, Member } from '../../types'
import { formatCurrency } from '../../utils/currency'
import BillCard from './BillCard'

type BillFilter = 'all' | 'unpaid' | 'partial' | 'paid'

interface BillListProps {
  homeName: string
  bills: Bill[]
  members: Member[]
  isPaying: (shareId: string) => boolean
  getPaymentError: (shareId: string) => string
  onPay: (billId: string, shareId: string) => void
  onClose: () => void
  busy?: boolean
}

// Determine payment status of an individual bill
function getBillStatus(bill: Bill): Exclude<BillFilter, 'all'> {
  const totalShares = bill.shares.length

  const paidShares = bill.shares.filter((share) => share.paidAt !== null).length

  if (paidShares === 0) {
    return 'unpaid'
  }

  if (paidShares === totalShares) {
    return 'paid'
  }

  return 'partial'
}

export default function BillList({
  homeName,
  bills,
  members,
  isPaying,
  getPaymentError,
  onPay,
  onClose,
  busy = false,
}: BillListProps) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<BillFilter>('all')

  // Calculate total bill amount
  const totalAmount = bills.reduce((total, bill) => total + bill.totalCents, 0)

  // Calculate total paid amount
  const paidAmount = bills.reduce(
    (total, bill) =>
      total +
      bill.shares
        .filter((share) => share.paidAt !== null)
        .reduce((sum, share) => sum + share.amountCents, 0),
    0,
  )

  // Calculate outstanding amount
  const outstandingAmount = bills.reduce(
    (total, bill) =>
      total +
      bill.shares
        .filter((share) => share.paidAt === null)
        .reduce((sum, share) => sum + share.amountCents, 0),
    0,
  )

  // Count bills by payment status
  const unpaidCount = bills.filter((bill) => getBillStatus(bill) === 'unpaid').length

  const partialCount = bills.filter((bill) => getBillStatus(bill) === 'partial').length

  const paidCount = bills.filter((bill) => getBillStatus(bill) === 'paid').length

  const filters: {
    label: string
    value: BillFilter
    count: number
  }[] = [
    {
      label: 'All',
      value: 'all',
      count: bills.length,
    },
    {
      label: 'Unpaid',
      value: 'unpaid',
      count: unpaidCount,
    },
    {
      label: 'Partial',
      value: 'partial',
      count: partialCount,
    },
    {
      label: 'Paid',
      value: 'paid',
      count: paidCount,
    },
  ]

  // Apply search and status filters
  const normalizedSearch = search.trim().toLowerCase()

  const filteredBills = bills.filter((bill) => {
    const matchesSearch = bill.title.toLowerCase().includes(normalizedSearch)

    const matchesFilter = filter === 'all' || getBillStatus(bill) === filter

    return matchesSearch && matchesFilter
  })

  function clearFilters() {
    setSearch('')
    setFilter('all')
  }

  return (
    <div className="bg-white p-6">
      {/* Modal header */}
      <div className="mb-6 flex items-center gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          <ReceiptText size={25} />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold text-slate-900">Bill History</h2>

          <p className="mt-1 truncate text-sm text-slate-500">
            {homeName} · {bills.length} {bills.length === 1 ? 'bill' : 'bills'}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close bill history"
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X size={22} />
        </button>
      </div>

      {/* Financial overview */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* Total amount */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-medium text-slate-500">Total Amount</p>

          <p className="mt-2 break-all text-xl font-bold text-slate-900">
            {formatCurrency(totalAmount)}
          </p>
        </div>

        {/* Paid amount */}
        <div className="rounded-xl border border-primary-100 bg-primary-50 p-4">
          <p className="text-xs font-medium text-primary-700">Paid Amount</p>

          <p className="mt-2 break-all text-xl font-bold text-primary-700">
            {formatCurrency(paidAmount)}
          </p>
        </div>

        {/* Outstanding amount */}
        <div className="rounded-xl border border-orange-100 bg-orange-50 p-4">
          <p className="text-xs font-medium text-orange-700">Outstanding</p>

          <p className="mt-2 break-all text-xl font-bold text-orange-700">
            {formatCurrency(outstandingAmount)}
          </p>
        </div>
      </div>

      {/* Search bar */}
      <div className="relative mb-4">
        <Search size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />

        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search bills by title..."
          aria-label="Search bills by title"
          disabled={busy}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-11 text-sm outline-none transition focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-100 disabled:opacity-50"
        />

        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            disabled={busy}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200 disabled:opacity-50"
          >
            <X size={17} />
          </button>
        )}
      </div>

      {/* Payment status filters */}
      <fieldset
        aria-label="Filter bills by payment status"
        className="mb-5 flex min-w-0 flex-wrap gap-2 border-0 p-0"
      >
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            disabled={busy}
            aria-pressed={filter === item.value}
            onClick={() => setFilter(item.value)}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
              filter === item.value
                ? 'bg-primary-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {item.label} ({item.count})
          </button>
        ))}
      </fieldset>

      {/* Result count */}
      <div className="mb-4 flex items-center justify-between">
        <p aria-live="polite" className="text-xs text-slate-500">
          Showing {filteredBills.length} of {bills.length} bills
        </p>

        {(search || filter !== 'all') && (
          <button
            type="button"
            onClick={clearFilters}
            disabled={busy}
            className="text-xs font-semibold text-primary-600 hover:text-primary-700 disabled:opacity-50"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Bill list */}
      {bills.length === 0 ? (
        // No bills created
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-12 text-center">
          <ReceiptText size={42} className="mx-auto mb-4 text-slate-300" />

          <h3 className="font-semibold text-slate-700">No bills yet</h3>

          <p className="mt-2 text-sm text-slate-500">
            Add your first bill to start tracking shared expenses.
          </p>
        </div>
      ) : filteredBills.length === 0 ? (
        // No matching search results
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-12 text-center">
          <SearchX size={42} className="mx-auto mb-4 text-slate-300" />

          <h3 className="font-semibold text-slate-700">No matching bills</h3>

          <p className="mt-2 text-sm text-slate-500">Try a different search or payment filter.</p>

          <button
            type="button"
            onClick={clearFilters}
            disabled={busy}
            className="mt-4 rounded-lg bg-primary-50 px-4 py-2 text-sm font-semibold text-primary-700 hover:bg-primary-100 disabled:opacity-50"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBills.map((bill) => (
            <BillCard
              key={bill.id}
              bill={bill}
              members={members}
              isPaying={isPaying}
              getPaymentError={getPaymentError}
              onPay={onPay}
            />
          ))}
        </div>
      )}

      {/* Modal footer */}
      <div className="mt-6 flex justify-end border-t border-slate-100 pt-5">
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Close
        </button>
      </div>
    </div>
  )
}

import {
  Calculator,
  ChartNoAxesCombined,
  House,
  Receipt,
  ReceiptText,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { useHomeData } from '../../hooks/useHomeData'
import { useSharePayment } from '../../hooks/useSharePayment'
import type { Home } from '../../types'
import { formatCurrency } from '../../utils/currency'
import AnalyticsDashboard from '../analytics/AnalyticsDashboard'
import AddMemberForm from '../forms/AddMemberForm'
import CreateBillForm from '../forms/CreateBillForm'
import DeleteHomeForm from '../forms/DeleteHomeForm'
import ErrorState from '../ui/ErrorState'
import Loading from '../ui/Loading'
import Modal from '../ui/Modal'
import BillList from './BillList'

interface HomeCardProps {
  home: Home
  onDelete: (homeId: string) => void
}
const avatarColors = [
  'bg-blue-100 text-blue-700',
  'bg-purple-100 text-purple-700',
  'bg-emerald-100 text-emerald-700',
  'bg-orange-100 text-orange-700',
  'bg-pink-100 text-pink-700',
]

export default function HomeCard({ home, onDelete }: HomeCardProps) {
  // Modal states
  const [showMemberForm, setShowMemberForm] = useState(false)
  const [showBillForm, setShowBillForm] = useState(false)
  const [showBillHistory, setShowBillHistory] = useState(false)
  const [showDeleteForm, setShowDeleteForm] = useState(false)
  const [showSplit, setShowSplit] = useState(false)
  const [showAnalytics, setShowAnalytics] = useState(false)

  // Form processing states
  const [memberFormBusy, setMemberFormBusy] = useState(false)
  const [billFormBusy, setBillFormBusy] = useState(false)
  const [deleteFormBusy, setDeleteFormBusy] = useState(false)
  // Home data
  const { members, bills, balances, totalOutstanding, loading, error, refresh, applyPayment } =
    useHomeData(home.id)

  // Payment management
  const { payShare, isPaying, getPaymentError, isBusy: paymentBusy } = useSharePayment()

  const modalOpen =
    showMemberForm || showBillForm || showBillHistory || showDeleteForm || showAnalytics

  // Calculate total bill amount
  const totalBillAmount = bills.reduce((total, bill) => total + bill.totalCents, 0)

  // Map member IDs to outstanding balances
  const balanceMap = new Map(
    balances.map((balance) => [balance.memberId, balance.outstandingCents]),
  )

  // Add member modal
  function openMemberForm() {
    setMemberFormBusy(false)
    setShowMemberForm(true)
  }

  function closeMemberForm() {
    if (!memberFormBusy) {
      setShowMemberForm(false)
    }
  }

  function handleMemberSuccess() {
    setMemberFormBusy(false)
    setShowMemberForm(false)
    refresh()
  }

  // Add bill modal
  function openBillForm() {
    setBillFormBusy(false)
    setShowBillForm(true)
  }

  function closeBillForm() {
    if (!billFormBusy) {
      setShowBillForm(false)
    }
  }

  function handleBillSuccess() {
    setBillFormBusy(false)
    setShowBillForm(false)
    setShowSplit(true)
    refresh()
  }

  // Bill history modal
  function openBillHistory() {
    setShowBillHistory(true)
  }

  function closeBillHistory() {
    if (!paymentBusy) {
      setShowBillHistory(false)

      // Reconcile local data with the backend
      refresh()
    }
  }
  // Delete home modal
  function openDeleteForm() {
    setDeleteFormBusy(false)
    setShowDeleteForm(true)
  }

  function closeDeleteForm() {
    if (!deleteFormBusy) {
      setShowDeleteForm(false)
    }
  }

  function handleDeleteSuccess(homeId: string) {
    setDeleteFormBusy(false)
    setShowDeleteForm(false)
    onDelete(homeId)
  }
  // Analytics modal
  function handleOpenAnalytics() {
    setShowAnalytics(true)
  }

  function handleCloseAnalytics() {
    setShowAnalytics(false)
  }

  // Record individual share payment
  async function handlePayment(billId: string, shareId: string) {
    const paidShare = await payShare(billId, shareId)

    if (!paidShare) {
      return
    }

    // Update bill and outstanding balance
    // only after backend confirmation
    applyPayment(billId, paidShare)
  }

  return (
    <>
      <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md">
        {/* Home header */}
        <div className="flex items-center gap-4">
          <div className="flex size-13 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <House size={26} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-xl font-bold text-slate-900">{home.name}</h3>

            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
              <Users size={14} />

              {loading
                ? 'Loading members...'
                : error
                  ? 'Members unavailable'
                  : `${members.length} ${members.length === 1 ? 'member' : 'members'}`}
            </p>
          </div>

          {/* Delete Home Button */}
          <button
            type="button"
            onClick={openDeleteForm}
            disabled={modalOpen || loading || paymentBusy}
            aria-label={`Delete ${home.name}`}
            aria-haspopup="dialog"
            title="Delete Home"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500 transition hover:bg-red-100 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 size={19} />
          </button>
        </div>

        <div className="my-5 border-t border-slate-100" />

        {/* Loading and error states */}
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : (
          <>
            {/* Members section */}
            <div className="mb-4 flex items-center justify-between">
              <h4 className="text-sm font-semibold text-slate-700">Members</h4>

              {showSplit && <span className="text-xs text-slate-500">Amount to pay</span>}
            </div>

            {members.length === 0 ? (
              <div className="rounded-xl bg-slate-50 py-8 text-center">
                <Users size={30} className="mx-auto mb-2 text-slate-300" />

                <p className="text-sm text-slate-500">No members added yet</p>

                <p className="mt-1 text-xs text-slate-400">Add members to start splitting bills</p>
              </div>
            ) : (
              <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
                {members.map((member, index) => {
                  const outstanding = balanceMap.get(member.id)

                  const color =
                    avatarColors[index % avatarColors.length] ?? 'bg-slate-100 text-slate-700'

                  return (
                    <div
                      key={member.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 transition hover:bg-slate-100"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${color}`}
                        >
                          {member.name.charAt(0).toUpperCase()}
                        </div>

                        <p className="truncate text-sm font-medium text-slate-700">{member.name}</p>
                      </div>

                      {showSplit && (
                        <span
                          className={`shrink-0 text-sm font-semibold ${
                            outstanding === 0 ? 'text-primary-600' : 'text-slate-900'
                          }`}
                        >
                          {outstanding === undefined ? '—' : formatCurrency(outstanding)}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {/* Financial summary */}
            <div className="mt-auto pt-5">
              <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">Total Bills</span>

                  <span className="font-semibold text-slate-900">{bills.length}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">Total Bill Amount</span>

                  <span className="font-semibold text-slate-900">
                    {formatCurrency(totalBillAmount)}
                  </span>
                </div>

                <div className="border-t border-slate-200" />

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-600">Outstanding</span>

                  <span className="text-xl font-bold text-primary-700">
                    {formatCurrency(totalOutstanding)}
                  </span>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              {/* Add Member */}
              <button
                type="button"
                disabled={modalOpen}
                onClick={openMemberForm}
                aria-haspopup="dialog"
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-700 transition hover:border-primary-500 hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <UserPlus size={17} />
                Add Member
              </button>

              {/* Add Bill */}
              <button
                type="button"
                disabled={members.length === 0 || modalOpen}
                onClick={openBillForm}
                aria-haspopup="dialog"
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold text-slate-700 transition hover:border-primary-500 hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ReceiptText size={17} />
                Add Bill
              </button>

              {/* Split Bill */}
              <button
                type="button"
                disabled={members.length === 0 || bills.length === 0 || modalOpen}
                aria-expanded={showSplit}
                onClick={() => setShowSplit((previous) => !previous)}
                className="flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-3 py-3 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Calculator size={18} />

                {showSplit ? 'Hide Split' : 'Split Bill'}
              </button>

              {/* View Bills */}
              <button
                type="button"
                disabled={modalOpen}
                onClick={openBillHistory}
                aria-haspopup="dialog"
                className="flex items-center justify-center gap-2 rounded-xl border border-primary-100 bg-primary-50 px-3 py-3 text-sm font-semibold text-primary-700 transition hover:border-primary-500 hover:bg-primary-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Receipt size={18} />
                View Bills
              </button>
            </div>

            {/* View Analytics */}
            <button
              type="button"
              onClick={handleOpenAnalytics}
              disabled={loading || Boolean(error) || modalOpen || paymentBusy}
              aria-haspopup="dialog"
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChartNoAxesCombined size={18} />
              View Analytics
            </button>
          </>
        )}
      </article>
      {/* Add Member Modal */}
      <Modal
        isOpen={showMemberForm}
        onClose={closeMemberForm}
        title={`Add Member — ${home.name}`}
        size="md"
        busy={memberFormBusy}
      >
        <AddMemberForm
          homeId={home.id}
          onBusyChange={setMemberFormBusy}
          onSuccess={handleMemberSuccess}
          onClose={closeMemberForm}
        />
      </Modal>

      {/* Add Bill Modal */}
      <Modal
        isOpen={showBillForm}
        onClose={closeBillForm}
        title={`Add New Bill — ${home.name}`}
        size="xl"
        busy={billFormBusy}
      >
        <CreateBillForm
          homeId={home.id}
          members={members}
          onBusyChange={setBillFormBusy}
          onSuccess={handleBillSuccess}
          onClose={closeBillForm}
        />
      </Modal>

      {/* Bill History Modal */}
      <Modal
        isOpen={showBillHistory}
        onClose={closeBillHistory}
        title={`Bill History — ${home.name}`}
        size="xl"
        busy={paymentBusy}
      >
        <BillList
          homeName={home.name}
          bills={bills}
          members={members}
          isPaying={isPaying}
          getPaymentError={getPaymentError}
          onPay={handlePayment}
          onClose={closeBillHistory}
          busy={paymentBusy}
        />
      </Modal>
      {/* Delete Home Modal */}
      <Modal
        isOpen={showDeleteForm}
        onClose={closeDeleteForm}
        title={`Delete Home — ${home.name}`}
        size="md"
        busy={deleteFormBusy}
      >
        <DeleteHomeForm
          home={home}
          onSuccess={handleDeleteSuccess}
          onClose={closeDeleteForm}
          onBusyChange={setDeleteFormBusy}
        />
      </Modal>

      {/* Analytics Modal */}
      <Modal
        isOpen={showAnalytics}
        onClose={handleCloseAnalytics}
        title={`Home Analytics — ${home.name}`}
        size="xl"
      >
        {showAnalytics && (
          <AnalyticsDashboard
            homeName={home.name}
            bills={bills}
            members={members}
            onClose={handleCloseAnalytics}
          />
        )}
      </Modal>
    </>
  )
}

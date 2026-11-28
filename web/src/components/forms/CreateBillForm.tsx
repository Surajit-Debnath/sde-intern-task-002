import { Calculator, LoaderCircle, ReceiptText, UploadCloud, X } from 'lucide-react'
import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import type { Bill, Member } from '../../types'
import { amountToCents } from '../../utils/amount'
import { formatCurrency } from '../../utils/currency'
import { calculateSplitPreview } from '../../utils/split'
import UploadBill from './UploadBill'

interface CreateBillFormProps {
  homeId: string
  members: Member[]
  onSuccess: (bill: Bill) => void
  onClose: () => void
  onBusyChange?: (busy: boolean) => void
}

export default function CreateBillForm({
  homeId,
  members,
  onSuccess,
  onClose,
  onBusyChange,
}: CreateBillFormProps) {
  const [mode, setMode] = useState<'manual' | 'upload'>('manual')

  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')

  const totalCents = amountToCents(amount)

  const preview = totalCents !== null ? calculateSplitPreview(totalCents, members) : []

  const busy = loading || processing

  // Synchronize busy state with the parent modal
  useEffect(() => {
    onBusyChange?.(busy)
  }, [busy, onBusyChange])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (busy) return

    if (!title.trim()) {
      setError('Bill title is required')
      return
    }

    if (totalCents === null) {
      setError('Enter a valid positive amount')
      return
    }

    if (members.length === 0) {
      setError('Add at least one member before creating a bill')
      return
    }

    setLoading(true)
    onBusyChange?.(true)
    setError('')

    try {
      const bill = await api.createBill(homeId, {
        title: title.trim(),
        totalCents,
      })

      onSuccess(bill)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create bill')
    } finally {
      setLoading(false)
      onBusyChange?.(false)
    }
  }

  return (
    <div className="bg-white p-6">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary-50 p-3 text-primary-600">
            <ReceiptText size={24} />
          </div>

          <div>
            <h3 className="text-lg font-bold text-slate-900">Add New Bill</h3>

            <p className="text-xs text-slate-500">Split among {members.length} members</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close bill form"
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X size={20} />
        </button>
      </div>

      {/* Mode selection */}
      <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          disabled={busy}
          aria-pressed={mode === 'manual'}
          onClick={() => setMode('manual')}
          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
            mode === 'manual' ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500'
          }`}
        >
          <ReceiptText size={17} />
          Manual Entry
        </button>

        <button
          type="button"
          disabled={busy}
          aria-pressed={mode === 'upload'}
          onClick={() => setMode('upload')}
          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
            mode === 'upload' ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500'
          }`}
        >
          <UploadCloud size={17} />
          Upload Bill
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* AI receipt upload */}
        {mode === 'upload' && (
          <UploadBill
            disabled={loading}
            onProcessingChange={(isProcessing) => {
              setProcessing(isProcessing)
              onBusyChange?.(loading || isProcessing)
            }}
            onAmountDetected={(detectedAmount) => {
              setAmount(detectedAmount)
              setError('')
            }}
            onTitleDetected={(detectedTitle) => {
              setTitle((previous) => previous.trim() || detectedTitle)
            }}
          />
        )}

        {/* Bill title */}
        <div>
          <label
            htmlFor={`billTitle-${homeId}`}
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Bill title
          </label>

          <input
            id={`billTitle-${homeId}`}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Electricity, groceries, rent..."
            required
            disabled={busy}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-100 disabled:cursor-not-allowed disabled:bg-slate-50"
          />
        </div>

        {/* Bill amount */}
        <div>
          <label
            htmlFor={`billAmount-${homeId}`}
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Total amount (USD)
          </label>

          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-medium text-slate-500">
              $
            </span>

            <input
              id={`billAmount-${homeId}`}
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
              disabled={busy}
              className="w-full rounded-xl border border-slate-300 py-3 pl-9 pr-4 text-sm outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-100 disabled:cursor-not-allowed disabled:bg-slate-50"
            />
          </div>

          {amount && totalCents === null && (
            <p className="mt-2 text-xs text-red-600">
              Enter a positive amount with at most two decimal places.
            </p>
          )}
        </div>

        {/* Split preview */}
        {preview.length > 0 && totalCents !== null && (
          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-4 flex items-center gap-2">
              <Calculator size={19} className="text-primary-600" />

              <h4 className="font-semibold text-slate-900">Split Preview</h4>
            </div>

            <div className="max-h-52 space-y-3 overflow-y-auto pr-1">
              {preview.map((share) => (
                <div key={share.memberId} className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700">
                      {share.name.charAt(0).toUpperCase()}
                    </div>

                    <span className="truncate text-sm text-slate-700">{share.name}</span>
                  </div>

                  <span className="shrink-0 text-sm font-semibold">
                    {formatCurrency(share.amountCents)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4">
              <span className="font-semibold">Total</span>

              <span className="text-xl font-bold text-primary-700">
                {formatCurrency(totalCents)}
              </span>
            </div>

            <p className="mt-3 text-xs text-slate-500">
              The backend calculates the final shares when the bill is saved.
            </p>
          </section>
        )}

        {/* Empty members warning */}
        {members.length === 0 && (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
            Add members before creating a bill.
          </p>
        )}

        {/* Error message */}
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {/* Form actions */}
        <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={busy || !title.trim() || totalCents === null || members.length === 0}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy && <LoaderCircle size={18} className="animate-spin" />}

            {processing ? 'Analyzing...' : loading ? 'Creating...' : 'Create Bill'}
          </button>
        </div>
      </form>
    </div>
  )
}

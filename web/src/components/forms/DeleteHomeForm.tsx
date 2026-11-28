import { AlertTriangle, LoaderCircle, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { api } from '../../services/api'
import type { Home } from '../../types'

interface DeleteHomeFormProps {
  home: Home
  onSuccess: (homeId: string) => void
  onClose: () => void
  onBusyChange?: (busy: boolean) => void
}

export default function DeleteHomeForm({
  home,
  onSuccess,
  onClose,
  onBusyChange,
}: DeleteHomeFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleDelete() {
    if (loading) return

    setLoading(true)
    onBusyChange?.(true)
    setError('')

    try {
      await api.deleteHome(home.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete home')

      setLoading(false)
      onBusyChange?.(false)
      return
    }

    setLoading(false)
    onBusyChange?.(false)
    onSuccess(home.id)
  }

  return (
    <div className="bg-white p-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex size-14 items-center justify-center rounded-full bg-red-100 text-red-600">
          <Trash2 size={28} />
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close delete confirmation"
          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 disabled:opacity-50"
        >
          <X size={22} />
        </button>
      </div>

      <h2 className="mt-5 text-xl font-bold text-slate-900">Delete Home?</h2>

      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        Are you sure you want to delete <strong>{home.name}</strong>?
      </p>

      {/* Warning */}
      <div className="mt-5 rounded-xl border border-red-100 bg-red-50 p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle size={20} className="shrink-0 text-red-600" />

          <div>
            <p className="text-sm font-semibold text-red-700">This action cannot be undone.</p>

            <p className="mt-2 text-xs leading-relaxed text-red-600">
              All members, bills, outstanding shares and payment records associated with this home
              will be permanently deleted.
            </p>
          </div>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Action buttons */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={handleDelete}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? <LoaderCircle size={17} className="animate-spin" /> : <Trash2 size={17} />}

          {loading ? 'Deleting...' : 'Delete Home'}
        </button>
      </div>
    </div>
  )
}

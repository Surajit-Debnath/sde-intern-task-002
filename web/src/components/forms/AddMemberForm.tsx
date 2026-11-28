import { LoaderCircle, UserPlus, X } from 'lucide-react'
import type { FormEvent } from 'react'
import { useId, useState } from 'react'
import { api } from '../../services/api'
import type { Member } from '../../types'

interface AddMemberFormProps {
  homeId: string
  onSuccess: (member: Member) => void
  onClose: () => void
  onBusyChange?: (busy: boolean) => void
}

export default function AddMemberForm({
  homeId,
  onSuccess,
  onClose,
  onBusyChange,
}: AddMemberFormProps) {
  const inputId = useId()

  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (loading) return

    if (!name.trim()) {
      setError('Member name is required')
      return
    }

    setLoading(true)
    onBusyChange?.(true)
    setError('')

    try {
      const member = await api.addMember(homeId, {
        name: name.trim(),
      })

      onSuccess(member)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add member')
    } finally {
      setLoading(false)
      onBusyChange?.(false)
    }
  }

  return (
    <div className="bg-white p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary-50 p-3 text-primary-600">
            <UserPlus size={24} />
          </div>

          <div>
            <h3 className="text-lg font-bold text-slate-900">Add Member</h3>

            <p className="mt-1 text-xs text-slate-500">Add a new member to this home</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close member form"
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X size={20} />
        </button>
      </div>

      {/* Member form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor={inputId} className="mb-2 block text-sm font-medium text-slate-700">
            Member name
          </label>

          <input
            id={inputId}
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setError('')
            }}
            placeholder="Enter member name"
            required
            disabled={loading}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-100 disabled:cursor-not-allowed disabled:bg-slate-50"
          />
        </div>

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
            onClick={onClose}
            disabled={loading}
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading || !name.trim()}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? <LoaderCircle size={18} className="animate-spin" /> : <UserPlus size={18} />}

            {loading ? 'Adding...' : 'Add Member'}
          </button>
        </div>
      </form>
    </div>
  )
}

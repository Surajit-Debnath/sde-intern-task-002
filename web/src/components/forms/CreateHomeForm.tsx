import { House, LoaderCircle, X } from 'lucide-react'
import type { FormEvent } from 'react'
import { useState } from 'react'
import { api } from '../../services/api'
import type { Home } from '../../types'

interface CreateHomeFormProps {
  onSuccess: (home: Home) => void
  onClose: () => void
}

export default function CreateHomeForm({ onSuccess, onClose }: CreateHomeFormProps) {
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (loading) return

    if (!name.trim()) {
      setError('Home name is required')
      return
    }

    setLoading(true)
    setError('')

    try {
      const home = await api.createHome({
        name: name.trim(),
      })

      onSuccess(home)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create home')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary-50 p-3 text-primary-600">
            <House size={24} />
          </div>

          <h2 className="text-xl font-semibold">Create Home</h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close form"
          className="rounded-lg p-2 hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="homeName" className="mb-2 block text-sm font-medium">
            Home name
          </label>

          <input
            id="homeName"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. College Hostel"
            disabled={loading}
            required
            className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading || !name.trim()}
            className="flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
          >
            {loading && <LoaderCircle size={18} className="animate-spin" />}

            {loading ? 'Creating...' : 'Create Home'}
          </button>
        </div>
      </form>
    </div>
  )
}

import { House, Plus } from 'lucide-react'

interface HomeSummaryProps {
  totalHomes: number
  onAddHome: () => void
}

export default function HomeSummary({ totalHomes, onAddHome }: HomeSummaryProps) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-5">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
          <House size={32} />
        </div>

        <div>
          <p className="text-sm font-medium text-slate-500">Total Homes</p>

          <h2 className="mt-1 text-4xl font-bold text-slate-900">{totalHomes}</h2>
        </div>
      </div>

      <button
        type="button"
        onClick={onAddHome}
        className="flex items-center gap-2 rounded-xl bg-primary-600 px-5 py-3 font-semibold text-white transition hover:bg-primary-700"
      >
        <Plus size={20} />
        Add Home
      </button>
    </section>
  )
}

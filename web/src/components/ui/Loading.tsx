import { LoaderCircle } from 'lucide-react'

export default function Loading() {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 py-16">
      <LoaderCircle size={32} className="animate-spin text-primary-600" />

      <p className="text-sm text-slate-500">Loading your data...</p>
    </div>
  )
}

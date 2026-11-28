import { AlertCircle, RefreshCw } from 'lucide-react'

interface ErrorStateProps {
  message: string
  onRetry?: () => void
}

export default function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5">
      <div className="flex items-center gap-3 text-red-700">
        <AlertCircle size={22} />

        <div>
          <h3 className="font-semibold">Something went wrong</h3>
          <p className="mt-1 text-sm">{message}</p>
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700"
        >
          <RefreshCw size={16} />
          Try again
        </button>
      )}
    </div>
  )
}

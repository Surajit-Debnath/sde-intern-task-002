import { Search, X } from 'lucide-react'

interface HomeSearchProps {
  value: string
  onChange: (value: string) => void
}

export default function HomeSearch({ value, onChange }: HomeSearchProps) {
  return (
    <div className="relative">
      <Search size={21} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />

      <input
        type="search"
        aria-label="Search homes"
        placeholder="Search homes by name..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-white py-4 pl-12 pr-12 text-sm shadow-sm outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
      />

      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange('')}
          className="absolute right-4 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"
        >
          <X size={18} />
        </button>
      )}
    </div>
  )
}

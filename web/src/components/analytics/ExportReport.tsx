import { AlertCircle, CheckCircle2, Download, FileSpreadsheet } from 'lucide-react'
import { useId, useState } from 'react'
import type { Bill, Member } from '../../types'
import { downloadExpenseReport, type ReportType } from '../../utils/export'

interface ExportReportProps {
  homeName: string
  bills: Bill[]
  members: Member[]
}

const reportOptions: {
  value: ReportType
  title: string
  description: string
}[] = [
  {
    value: 'complete',
    title: 'Complete Expense Report',
    description: 'Financial summary, bills, members and payment records.',
  },
  {
    value: 'bills',
    title: 'Bill Report',
    description: 'Individual bills, amounts and settlement status.',
  },
  {
    value: 'members',
    title: 'Member Contribution Report',
    description: 'Total shares, paid amounts and outstanding balances.',
  },
  {
    value: 'payments',
    title: 'Payment Records',
    description: 'Individual shares, payment status and payment dates.',
  },
]

export default function ExportReport({ homeName, bills, members }: ExportReportProps) {
  const groupId = useId()

  const [reportType, setReportType] = useState<ReportType>('complete')

  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  function handleDownload() {
    setError('')
    setSuccess(false)

    try {
      downloadExpenseReport(homeName, bills, members, reportType)

      setSuccess(true)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate expense report')
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Section header */}
      <div className="mb-5 flex items-center gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          <FileSpreadsheet size={25} aria-hidden="true" />
        </div>

        <div>
          <h3 className="text-lg font-bold text-slate-900">Export Expense Report</h3>

          <p className="mt-1 text-sm text-slate-500">Download your household financial records</p>
        </div>
      </div>

      {/* Report selection */}
      <fieldset className="min-w-0 space-y-3 border-0 p-0">
        <legend className="mb-3 text-sm font-semibold text-slate-700">Select Report Type</legend>

        {reportOptions.map((option) => (
          <label
            key={option.value}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
              reportType === option.value
                ? 'border-primary-500 bg-primary-50'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <input
              type="radio"
              name={groupId}
              value={option.value}
              checked={reportType === option.value}
              onChange={() => {
                setReportType(option.value)
                setSuccess(false)
                setError('')
              }}
              className="mt-1 size-4 shrink-0 accent-primary-600"
            />

            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-800">{option.title}</span>

              <span className="mt-1 block text-xs leading-relaxed text-slate-500">
                {option.description}
              </span>
            </span>
          </label>
        ))}
      </fieldset>

      {/* File format information */}
      <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
        <div className="flex items-center gap-3">
          <FileSpreadsheet size={22} className="shrink-0 text-primary-600" />

          <div>
            <p className="text-sm font-semibold text-slate-700">CSV (.csv)</p>

            <p className="mt-1 text-xs text-slate-500">Excel and Google Sheets compatible</p>
          </div>
        </div>
      </div>

      {/* Empty data information */}
      {bills.length === 0 && (
        <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
          No bills have been recorded yet. Your report will contain only the available information.
        </p>
      )}

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-600"
        >
          <AlertCircle size={18} className="shrink-0" />
          {error}
        </div>
      )}

      {/* Success message */}
      {success && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700"
        >
          <CheckCircle2 size={18} className="shrink-0" />
          Report generated. Download requested.
        </div>
      )}

      {/* Download button */}
      <button
        type="button"
        onClick={handleDownload}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700"
      >
        <Download size={18} />
        Download Report
      </button>

      <p className="mt-3 text-center text-xs text-slate-400">
        Reports are generated locally in your browser.
      </p>
    </section>
  )
}

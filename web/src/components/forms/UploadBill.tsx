import { ArrowRightLeft, FileImage, LoaderCircle, Sparkles, UploadCloud } from 'lucide-react'
import type { ChangeEvent } from 'react'
import { useState } from 'react'
import type { CurrencyConversion } from '../../services/ocr'
import { recognizeBill } from '../../services/ocr'

interface UploadBillProps {
  onAmountDetected: (amount: string) => void
  onTitleDetected?: (title: string) => void
  onProcessingChange: (processing: boolean) => void
  disabled?: boolean
}

export default function UploadBill({
  onAmountDetected,
  onTitleDetected,
  onProcessingChange,
  disabled = false,
}: UploadBillProps) {
  const [fileName, setFileName] = useState('')
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [detectedAmount, setDetectedAmount] = useState('')
  const [detectedTitle, setDetectedTitle] = useState('')
  const [conversion, setConversion] = useState<CurrencyConversion | null>(null)
  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]

    event.target.value = ''

    if (!file || processing || disabled) return

    setError('')
    setDetectedAmount('')
    setDetectedTitle('')
    setFileName('')
    setConversion(null)
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

    if (!allowedTypes.includes(file.type)) {
      setError('Please upload a JPG, PNG or WebP image.')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image must not exceed 10 MB.')
      return
    }

    if (file.size === 0) {
      setError('Image cannot be empty.')
      return
    }

    setFileName(file.name)
    setProcessing(true)
    onProcessingChange(true)

    try {
      const result = await recognizeBill(file)

      if (!result.amount) {
        setError('Could not detect the bill amount.')
        return
      }

      if (result.currency !== 'USD') {
        setError(
          result.currency
            ? `Detected currency: ${result.currency}. This application uses USD. Please enter the correct USD amount manually.`
            : 'Could not verify the currency. Please enter the USD amount manually.',
        )

        return
      }
      setConversion(result.conversion)
      setDetectedAmount(result.amount)
      onAmountDetected(result.amount)

      if (result.title) {
        setDetectedTitle(result.title)
        onTitleDetected?.(result.title)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to recognize the bill.')
    } finally {
      setProcessing(false)
      onProcessingChange(false)
    }
  }

  return (
    <div className="space-y-3">
      <label
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition ${
          processing || disabled
            ? 'cursor-not-allowed opacity-60'
            : 'cursor-pointer hover:border-primary-500 hover:bg-primary-50'
        }`}
      >
        <UploadCloud size={36} className="mb-3 text-primary-600" />

        <span className="font-semibold text-slate-700">Upload Bill Image</span>

        <span className="mt-1 text-xs text-slate-500">JPG, PNG or WebP — maximum 10 MB</span>

        <span className="mt-3 flex items-center gap-1 rounded-full bg-primary-100 px-3 py-1 text-xs font-medium text-primary-700">
          <Sparkles size={13} />
          Powered by Gemini AI
        </span>

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleUpload}
          disabled={processing || disabled}
          className="sr-only"
        />
      </label>

      <p className="text-xs text-slate-500">
        Your receipt will be sent to Google Gemini for analysis. Avoid uploading sensitive
        information.
      </p>

      {fileName && (
        <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-3 text-sm">
          <FileImage size={18} className="shrink-0 text-slate-500" />

          <span className="truncate">{fileName}</span>
        </div>
      )}

      {processing && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl bg-primary-50 p-4 text-primary-700"
        >
          <LoaderCircle size={22} className="shrink-0 animate-spin" />

          <div>
            <p className="text-sm font-semibold">Analyzing your bill...</p>

            <p className="mt-1 text-xs">Gemini is identifying the title and total amount.</p>
          </div>
        </div>
      )}

      {conversion && conversion.originalCurrency !== 'USD' && (
        <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
            <ArrowRightLeft size={18} />
            Currency Converted
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">Original amount</p>

              <p className="text-lg font-bold text-slate-800">
                {new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: conversion.originalCurrency,
                }).format(Number(conversion.originalAmount))}
              </p>
            </div>

            <ArrowRightLeft size={20} className="shrink-0 text-blue-500" />

            <div className="text-right">
              <p className="text-xs text-slate-500">Converted amount</p>

              <p className="text-lg font-bold text-primary-700">${conversion.convertedAmount}</p>
            </div>
          </div>

          <p className="text-xs text-slate-600">
            1 {conversion.originalCurrency} = {conversion.exchangeRate.toPrecision(6)} USD
          </p>

          {conversion.rateUpdatedAt && (
            <p className="text-xs text-slate-500">Rate updated: {conversion.rateUpdatedAt}</p>
          )}

          <a
            href="https://www.exchangerate-api.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-blue-600 underline"
          >
            Rates By Exchange Rate API
          </a>
        </div>
      )}

      {detectedAmount && (
        <div className="space-y-3 rounded-xl border border-primary-100 bg-primary-50 p-4">
          <div className="flex items-center gap-2 font-semibold text-primary-700">
            <Sparkles size={18} />
            AI Extraction Complete
          </div>

          {detectedTitle && (
            <div>
              <p className="text-xs text-slate-500">Detected title</p>

              <p className="font-medium text-slate-800">{detectedTitle}</p>
            </div>
          )}

          <div>
            <p className="text-xs text-slate-500">Detected amount</p>

            <p className="text-2xl font-bold text-primary-700">${detectedAmount}</p>
          </div>

          <p className="text-xs text-primary-700">
            Verify the extracted details before creating the bill.
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}

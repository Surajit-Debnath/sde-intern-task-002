export interface CurrencyConversion {
  originalAmount: string
  originalCurrency: string
  convertedAmount: string
  convertedCurrency: 'USD'
  exchangeRate: number
  rateUpdatedAt: string | null
}

export interface OCRResult {
  title: string | null
  amount: string | null
  currency: string | null
  conversion: CurrencyConversion
}
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export async function recognizeBill(file: File): Promise<OCRResult> {
  const formData = new FormData()

  formData.append('image', file)

  const response = await fetch(`${API_URL}/api/ocr/extract`, {
    method: 'POST',
    body: formData,
    signal: AbortSignal.timeout(105000),
  })

  if (!response.ok) {
    const data = await response.json().catch(() => null)

    throw new Error(data?.error || 'Failed to recognize bill')
  }

  return (await response.json()) as OCRResult
}

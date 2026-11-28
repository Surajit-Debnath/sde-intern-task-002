import { isRecord } from '../utils/validation'

export interface CurrencyConversion {
  originalAmount: string
  originalCurrency: string
  convertedAmount: string
  convertedCurrency: 'USD'
  exchangeRate: number
  rateUpdatedAt: string | null
}

interface RateCache {
  rates: Record<string, unknown>
  updatedAt: string | null
  expiresAt: number
}

let cache: RateCache | null = null

async function getExchangeRates(): Promise<RateCache> {
  if (cache && Date.now() < cache.expiresAt) {
    return cache
  }

  const response = await fetch('https://open.er-api.com/v6/latest/USD', {
    signal: AbortSignal.timeout(10000),
  })

  if (!response.ok) {
    throw new Error('Exchange rate service unavailable')
  }

  const data: unknown = await response.json()

  if (
    !isRecord(data) ||
    data.result !== 'success' ||
    data.base_code !== 'USD' ||
    !isRecord(data.rates)
  ) {
    throw new Error('Invalid exchange rate response')
  }

  cache = {
    rates: data.rates,

    updatedAt: typeof data.time_last_update_utc === 'string' ? data.time_last_update_utc : null,

    expiresAt: Date.now() + 60 * 60 * 1000,
  }

  return cache
}

export async function convertToUSD(amount: string, currency: string): Promise<CurrencyConversion> {
  const normalizedCurrency = currency.toUpperCase()
  const numericAmount = Number(amount)

  if (!/^\d+(\.\d{1,2})?$/.test(amount) || !Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error('Invalid currency amount')
  }

  if (!/^[A-Z]{3}$/.test(normalizedCurrency)) {
    throw new Error('Invalid currency code')
  }

  if (normalizedCurrency === 'USD') {
    return {
      originalAmount: amount,
      originalCurrency: 'USD',
      convertedAmount: numericAmount.toFixed(2),
      convertedCurrency: 'USD',
      exchangeRate: 1,
      rateUpdatedAt: null,
    }
  }

  const data = await getExchangeRates()

  const rate = data.rates[normalizedCurrency]

  if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
    throw new Error(`Unsupported currency: ${normalizedCurrency}`)
  }

  const exchangeRate = 1 / rate

  const convertedCents = Math.round(numericAmount * exchangeRate * 100)

  if (!Number.isSafeInteger(convertedCents) || convertedCents <= 0) {
    throw new Error('Invalid converted amount')
  }

  return {
    originalAmount: amount,
    originalCurrency: normalizedCurrency,
    convertedAmount: (convertedCents / 100).toFixed(2),
    convertedCurrency: 'USD',
    exchangeRate,
    rateUpdatedAt: data.updatedAt,
  }
}

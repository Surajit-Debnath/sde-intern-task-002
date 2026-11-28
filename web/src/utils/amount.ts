export function amountToCents(value: string): number | null {
  const normalized = value.trim()

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null
  }

  const [whole = '0', fraction = ''] = normalized.split('.')

  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))

  if (!Number.isSafeInteger(cents) || cents <= 0) {
    return null
  }

  return cents
}

export function splitBill(totalCents: number, memberCount: number): number[] {
  if (!Number.isSafeInteger(totalCents) || totalCents <= 0) {
    throw new Error('Invalid bill amount')
  }

  if (!Number.isSafeInteger(memberCount) || memberCount <= 0) {
    throw new Error('Invalid member count')
  }

  const baseShare = Math.floor(totalCents / memberCount)
  const remainder = totalCents % memberCount

  return Array.from({ length: memberCount }, (_, index) => baseShare + (index < remainder ? 1 : 0))
}

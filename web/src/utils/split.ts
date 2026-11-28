import type { Member } from '../types'

export function calculateSplitPreview(totalCents: number, members: Member[]) {
  if (!Number.isSafeInteger(totalCents) || totalCents <= 0 || members.length === 0) {
    return []
  }

  const baseAmount = Math.floor(totalCents / members.length)

  const remainder = totalCents % members.length

  return members.map((member, index) => ({
    memberId: member.id,
    name: member.name,
    amountCents: baseAmount + (index < remainder ? 1 : 0),
  }))
}

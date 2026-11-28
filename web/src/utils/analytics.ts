import type { Bill, Member } from '../types'

export function calculateHomeAnalytics(bills: Bill[], members: Member[]) {
  const shares = bills.flatMap((bill) => bill.shares)

  const totalExpenses = bills.reduce((total, bill) => total + bill.totalCents, 0)

  const totalPaid = shares
    .filter((share) => share.paidAt !== null)
    .reduce((total, share) => total + share.amountCents, 0)

  const totalOutstanding = shares
    .filter((share) => share.paidAt === null)
    .reduce((total, share) => total + share.amountCents, 0)

  const settlementPercentage = totalExpenses > 0 ? Math.round((totalPaid / totalExpenses) * 100) : 0

  const memberContributions = members.map((member) => {
    const memberShares = shares.filter((share) => share.memberId === member.id)

    const paidCents = memberShares
      .filter((share) => share.paidAt !== null)
      .reduce((total, share) => total + share.amountCents, 0)

    const outstandingCents = memberShares
      .filter((share) => share.paidAt === null)
      .reduce((total, share) => total + share.amountCents, 0)

    return {
      memberId: member.id,
      name: member.name,
      paidCents,
      outstandingCents,
      totalCents: paidCents + outstandingCents,
    }
  })

  const expenseBreakdown = bills.map((bill) => ({
    billId: bill.id,
    title: bill.title,
    amountCents: bill.totalCents,
  }))

  const fullyPaidBills = bills.filter(
    (bill) => bill.shares.length > 0 && bill.shares.every((share) => share.paidAt !== null),
  ).length

  return {
    totalExpenses,
    totalPaid,
    totalOutstanding,
    totalBills: bills.length,
    totalMembers: members.length,
    fullyPaidBills,
    unsettledBills: bills.length - fullyPaidBills,
    settlementPercentage,
    memberContributions,
    expenseBreakdown,
  }
}

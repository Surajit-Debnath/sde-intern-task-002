import { describe, expect, it } from 'vitest'
import type { Bill, Member } from '../types'
import { calculateHomeAnalytics } from './analytics'

const members: Member[] = [
  { id: 'member-1', name: 'Rahul' },
  { id: 'member-2', name: 'Amit' },
  { id: 'member-3', name: 'Priya' },
]

const bills: Bill[] = [
  {
    id: 'bill-1',
    homeId: 'home-1',
    title: 'Rent',
    totalCents: 60000,
    shares: [
      {
        id: 'share-1',
        memberId: 'member-1',
        amountCents: 20000,
        paidAt: '2026-11-28T10:00:00Z',
      },
      {
        id: 'share-2',
        memberId: 'member-2',
        amountCents: 20000,
        paidAt: '2026-11-28T10:00:00Z',
      },
      {
        id: 'share-3',
        memberId: 'member-3',
        amountCents: 20000,
        paidAt: null,
      },
    ],
  },
  {
    id: 'bill-2',
    homeId: 'home-1',
    title: 'Groceries',
    totalCents: 30000,
    shares: [
      {
        id: 'share-4',
        memberId: 'member-1',
        amountCents: 10000,
        paidAt: '2026-11-28T10:00:00Z',
      },
      {
        id: 'share-5',
        memberId: 'member-2',
        amountCents: 10000,
        paidAt: '2026-11-28T10:00:00Z',
      },
      {
        id: 'share-6',
        memberId: 'member-3',
        amountCents: 10000,
        paidAt: '2026-11-28T10:00:00Z',
      },
    ],
  },
]

describe('calculateHomeAnalytics', () => {
  it('calculates total household expenses', () => {
    const result = calculateHomeAnalytics(bills, members)

    expect(result.totalExpenses).toBe(90000)
  })

  it('calculates total paid amount', () => {
    const result = calculateHomeAnalytics(bills, members)

    expect(result.totalPaid).toBe(70000)
  })

  it('calculates outstanding amount', () => {
    const result = calculateHomeAnalytics(bills, members)

    expect(result.totalOutstanding).toBe(20000)
  })

  it('maintains financial consistency', () => {
    const result = calculateHomeAnalytics(bills, members)

    expect(result.totalPaid + result.totalOutstanding).toBe(result.totalExpenses)
  })

  it('calculates settlement percentage', () => {
    const result = calculateHomeAnalytics(bills, members)

    expect(result.settlementPercentage).toBe(78)
  })

  it('counts total bills', () => {
    const result = calculateHomeAnalytics(bills, members)

    expect(result.totalBills).toBe(2)
  })

  it('counts total members', () => {
    const result = calculateHomeAnalytics(bills, members)

    expect(result.totalMembers).toBe(3)
  })

  it('counts fully paid bills', () => {
    const result = calculateHomeAnalytics(bills, members)

    expect(result.fullyPaidBills).toBe(1)
  })

  it('counts unsettled bills', () => {
    const result = calculateHomeAnalytics(bills, members)

    expect(result.unsettledBills).toBe(1)
  })

  it('calculates a fully settled member contribution', () => {
    const result = calculateHomeAnalytics(bills, members)

    const member = result.memberContributions.find((item) => item.memberId === 'member-1')

    expect(member).toEqual({
      memberId: 'member-1',
      name: 'Rahul',
      paidCents: 30000,
      outstandingCents: 0,
      totalCents: 30000,
    })
  })

  it('calculates a partially settled member contribution', () => {
    const result = calculateHomeAnalytics(bills, members)

    const member = result.memberContributions.find((item) => item.memberId === 'member-3')

    expect(member).toEqual({
      memberId: 'member-3',
      name: 'Priya',
      paidCents: 10000,
      outstandingCents: 20000,
      totalCents: 30000,
    })
  })

  it('generates the expense breakdown', () => {
    const result = calculateHomeAnalytics(bills, members)

    expect(result.expenseBreakdown).toEqual([
      {
        billId: 'bill-1',
        title: 'Rent',
        amountCents: 60000,
      },
      {
        billId: 'bill-2',
        title: 'Groceries',
        amountCents: 30000,
      },
    ])
  })

  it('handles an empty home', () => {
    const result = calculateHomeAnalytics([], [])

    expect(result.totalExpenses).toBe(0)
    expect(result.totalPaid).toBe(0)
    expect(result.totalOutstanding).toBe(0)
    expect(result.totalBills).toBe(0)
    expect(result.totalMembers).toBe(0)
    expect(result.settlementPercentage).toBe(0)
    expect(result.fullyPaidBills).toBe(0)
    expect(result.unsettledBills).toBe(0)
    expect(result.memberContributions).toEqual([])
    expect(result.expenseBreakdown).toEqual([])
  })

  it('handles members without bills', () => {
    const result = calculateHomeAnalytics([], members)

    expect(result.memberContributions).toHaveLength(3)

    for (const member of result.memberContributions) {
      expect(member.paidCents).toBe(0)
      expect(member.outstandingCents).toBe(0)
      expect(member.totalCents).toBe(0)
    }
  })

  it('handles completely unpaid bills', () => {
    const unpaidBills = bills.map((bill) => ({
      ...bill,
      shares: bill.shares.map((share) => ({
        ...share,
        paidAt: null,
      })),
    }))

    const result = calculateHomeAnalytics(unpaidBills, members)

    expect(result.totalPaid).toBe(0)
    expect(result.totalOutstanding).toBe(90000)
    expect(result.settlementPercentage).toBe(0)
    expect(result.fullyPaidBills).toBe(0)
    expect(result.unsettledBills).toBe(2)
  })

  it('handles completely paid bills', () => {
    const paidBills = bills.map((bill) => ({
      ...bill,
      shares: bill.shares.map((share) => ({
        ...share,
        paidAt: '2026-11-28T10:00:00Z',
      })),
    }))

    const result = calculateHomeAnalytics(paidBills, members)

    expect(result.totalPaid).toBe(90000)
    expect(result.totalOutstanding).toBe(0)
    expect(result.settlementPercentage).toBe(100)
    expect(result.fullyPaidBills).toBe(2)
    expect(result.unsettledBills).toBe(0)
  })

  it('handles a newly added member without previous shares', () => {
    const updatedMembers = [...members, { id: 'member-4', name: 'Rohan' }]

    const result = calculateHomeAnalytics(bills, updatedMembers)

    expect(result.totalMembers).toBe(4)

    expect(result.memberContributions.find((member) => member.memberId === 'member-4')).toEqual({
      memberId: 'member-4',
      name: 'Rohan',
      paidCents: 0,
      outstandingCents: 0,
      totalCents: 0,
    })
  })

  it('preserves exact amounts for uneven splits', () => {
    const unevenBills: Bill[] = [
      {
        id: 'bill-3',
        homeId: 'home-1',
        title: 'Internet',
        totalCents: 100,
        shares: members.map((member, index) => ({
          id: `uneven-share-${index}`,
          memberId: member.id,
          amountCents: index === 0 ? 34 : 33,
          paidAt: null,
        })),
      },
    ]

    const result = calculateHomeAnalytics(unevenBills, members)

    expect(result.totalExpenses).toBe(100)
    expect(result.totalOutstanding).toBe(100)

    expect(result.memberContributions.map((member) => member.totalCents)).toEqual([34, 33, 33])
  })

  it('does not mutate the original input data', () => {
    const originalBills = JSON.stringify(bills)
    const originalMembers = JSON.stringify(members)

    calculateHomeAnalytics(bills, members)

    expect(JSON.stringify(bills)).toBe(originalBills)
    expect(JSON.stringify(members)).toBe(originalMembers)
  })
})

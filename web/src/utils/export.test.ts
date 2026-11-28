import { describe, expect, it } from 'vitest'
import type { Bill, Member } from '../types'
import { generateExpenseReport, rowsToCSV } from './export'

const members: Member[] = [
  { id: 'member-1', name: 'Rahul' },
  { id: 'member-2', name: 'Amit' },
]

const bills: Bill[] = [
  {
    id: 'bill-1',
    homeId: 'home-1',
    title: 'Electricity',
    totalCents: 10001,
    shares: [
      {
        id: 'share-1',
        memberId: 'member-1',
        amountCents: 5001,
        paidAt: '2026-11-28T10:00:00Z',
      },
      {
        id: 'share-2',
        memberId: 'member-2',
        amountCents: 5000,
        paidAt: null,
      },
    ],
  },
]

describe('rowsToCSV', () => {
  it('converts rows into CSV format', () => {
    const result = rowsToCSV([
      ['Name', 'Amount'],
      ['Rahul', 100],
    ])

    expect(result).toBe('"Name","Amount"\r\n"Rahul","100"')
  })

  it('escapes commas inside values', () => {
    expect(rowsToCSV([['Rent, Electricity']])).toBe('"Rent, Electricity"')
  })

  it('escapes double quotes', () => {
    expect(rowsToCSV([['Rahul "Roy"']])).toBe('"Rahul ""Roy"""')
  })

  it('preserves multiline text', () => {
    expect(rowsToCSV([['First line\nSecond line']])).toBe('"First line\nSecond line"')
  })

  it('handles null values', () => {
    expect(rowsToCSV([[null]])).toBe('""')
  })

  it('handles empty rows', () => {
    expect(rowsToCSV([])).toBe('')
  })

  it('preserves Unicode characters', () => {
    expect(rowsToCSV([['বাংলা', 'हिन्दी']])).toBe('"বাংলা","हिन्दी"')
  })

  it.each([
    '=SUM(A1:A10)',
    '+1+2',
    '-1+2',
    '@SUM(A1:A10)',
    '  =SUM(A1:A10)',
    '\t=SUM(A1:A10)',
    '\r=SUM(A1:A10)',
    '\n=SUM(A1:A10)',
  ])('protects against formula injection: %s', (value) => {
    expect(rowsToCSV([[value]])).toBe(`"'${value}"`)
  })
})

describe('generateExpenseReport', () => {
  it('generates a bill report', () => {
    const report = generateExpenseReport('Test Home', bills, members, 'bills')

    expect(report).toContain('"Bill Title"')
    expect(report).toContain('"Electricity"')
    expect(report).toContain('"100.01"')
    expect(report).toContain('"50.01"')
    expect(report).toContain('"50.00"')
    expect(report).toContain('"Partially Paid"')
  })

  it('generates a member contribution report', () => {
    const report = generateExpenseReport('Test Home', bills, members, 'members')

    expect(report).toContain('"Member Name"')
    expect(report).toContain('"Rahul"')
    expect(report).toContain('"Amit"')
    expect(report).toContain('"100.00%"')
    expect(report).toContain('"0.00%"')
  })

  it('generates individual payment records', () => {
    const report = generateExpenseReport('Test Home', bills, members, 'payments')

    expect(report).toContain('"share-1"')
    expect(report).toContain('"share-2"')
    expect(report).toContain('"Paid"')
    expect(report).toContain('"Unpaid"')
    expect(report).toContain('"2026-11-28T10:00:00Z"')
  })

  it('generates a complete expense report', () => {
    const report = generateExpenseReport('Test Home', bills, members, 'complete')

    expect(report).toContain('"SPLITSHARE EXPENSE REPORT"')
    expect(report).toContain('"Test Home"')
    expect(report).toContain('"FINANCIAL SUMMARY"')
    expect(report).toContain('"BILL REPORT"')
    expect(report).toContain('"MEMBER CONTRIBUTIONS"')
    expect(report).toContain('"PAYMENT RECORDS"')
    expect(report).toContain('"USD"')
  })

  it('generates a report for an empty home', () => {
    const report = generateExpenseReport('Empty Home', [], [], 'complete')

    expect(report).toContain('"Empty Home"')
    expect(report).toContain('"Total Bills","0"')
    expect(report).toContain('"Total Expenses (USD)","0.00"')
  })

  it('protects user-controlled bill titles', () => {
    const unsafeBills = bills.map((bill) => ({
      ...bill,
      title: '=SUM(A1:A10)',
    }))

    const report = generateExpenseReport('Test Home', unsafeBills, members, 'bills')

    expect(report).toContain(`"'=SUM(A1:A10)"`)
  })

  it('protects user-controlled member names', () => {
    const unsafeMembers = members.map((member) => ({
      ...member,
      name: '@SUM(A1:A10)',
    }))

    const report = generateExpenseReport('Test Home', bills, unsafeMembers, 'members')

    expect(report).toContain(`"'@SUM(A1:A10)"`)
  })

  it('handles missing member information', () => {
    const report = generateExpenseReport('Test Home', bills, [], 'payments')

    expect(report).toContain('"Unknown Member"')
  })
})

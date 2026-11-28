import type { Bill, Member } from '../types'
import { calculateHomeAnalytics } from './analytics'

export type ReportType = 'complete' | 'bills' | 'members' | 'payments'

type CSVCell = string | number | null
type CSVRow = CSVCell[]

// Convert integer cents into decimal USD amounts
function toDollars(cents: number): string {
  return (cents / 100).toFixed(2)
}

// Escape CSV values and prevent spreadsheet formula injection
function escapeCSV(value: CSVCell): string {
  let text = String(value ?? '')

  if (typeof value === 'string' && /^[\s]*[=+\-@]|^[\t\r\n]/.test(text)) {
    text = `'${text}`
  }

  return `"${text.replace(/"/g, '""')}"`
}

// Convert rows into CSV content
export function rowsToCSV(rows: CSVRow[]): string {
  return rows.map((row) => row.map(escapeCSV).join(',')).join('\r\n')
}

// Generate a safe filename
function sanitizeFilename(name: string): string {
  return (
    name
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase()
      .slice(0, 80) || 'home'
  )
}

// Generate bill report rows
function createBillRows(bills: Bill[]): CSVRow[] {
  return [
    [
      'Bill Title',
      'Total Amount (USD)',
      'Paid Amount (USD)',
      'Outstanding (USD)',
      'Total Shares',
      'Paid Shares',
      'Status',
    ],

    ...bills.map((bill): CSVRow => {
      const paidShares = bill.shares.filter((share) => share.paidAt !== null)

      const paidAmount = paidShares.reduce((total, share) => total + share.amountCents, 0)

      const outstandingAmount = bill.shares
        .filter((share) => share.paidAt === null)
        .reduce((total, share) => total + share.amountCents, 0)

      const status =
        bill.shares.length === 0
          ? 'No Shares'
          : paidShares.length === 0
            ? 'Unpaid'
            : paidShares.length === bill.shares.length
              ? 'Fully Paid'
              : 'Partially Paid'

      return [
        bill.title,
        toDollars(bill.totalCents),
        toDollars(paidAmount),
        toDollars(outstandingAmount),
        bill.shares.length,
        paidShares.length,
        status,
      ]
    }),
  ]
}

// Generate member contribution rows
function createMemberRows(analytics: ReturnType<typeof calculateHomeAnalytics>): CSVRow[] {
  return [
    [
      'Member Name',
      'Total Share (USD)',
      'Paid Amount (USD)',
      'Outstanding (USD)',
      'Settlement Percentage',
    ],

    ...analytics.memberContributions.map((member): CSVRow => {
      const percentage =
        member.totalCents > 0 ? ((member.paidCents / member.totalCents) * 100).toFixed(2) : '0.00'

      return [
        member.name,
        toDollars(member.totalCents),
        toDollars(member.paidCents),
        toDollars(member.outstandingCents),
        `${percentage}%`,
      ]
    }),
  ]
}

// Generate individual payment records
function createPaymentRows(bills: Bill[], members: Member[]): CSVRow[] {
  const memberMap = new Map(members.map((member) => [member.id, member.name]))

  return [
    [
      'Bill ID',
      'Bill Title',
      'Share ID',
      'Member Name',
      'Share Amount (USD)',
      'Payment Status',
      'Paid At',
    ],

    ...bills.flatMap((bill) =>
      bill.shares.map(
        (share): CSVRow => [
          bill.id,
          bill.title,
          share.id,
          memberMap.get(share.memberId) ?? 'Unknown Member',
          toDollars(share.amountCents),
          share.paidAt !== null ? 'Paid' : 'Unpaid',
          share.paidAt ?? '',
        ],
      ),
    ),
  ]
}

// Generate report content
export function generateExpenseReport(
  homeName: string,
  bills: Bill[],
  members: Member[],
  reportType: ReportType,
): string {
  const analytics = calculateHomeAnalytics(bills, members)

  const billRows = createBillRows(bills)
  const memberRows = createMemberRows(analytics)
  const paymentRows = createPaymentRows(bills, members)

  switch (reportType) {
    case 'bills':
      return rowsToCSV(billRows)

    case 'members':
      return rowsToCSV(memberRows)

    case 'payments':
      return rowsToCSV(paymentRows)

    case 'complete':
      return rowsToCSV([
        ['SPLITSHARE EXPENSE REPORT'],
        ['Home', homeName],
        ['Generated At', new Date().toISOString()],
        ['Currency', 'USD'],
        [],
        ['FINANCIAL SUMMARY'],
        ['Total Members', analytics.totalMembers],
        ['Total Bills', analytics.totalBills],
        ['Total Expenses (USD)', toDollars(analytics.totalExpenses)],
        ['Total Paid (USD)', toDollars(analytics.totalPaid)],
        ['Outstanding (USD)', toDollars(analytics.totalOutstanding)],
        ['Settlement Percentage', `${analytics.settlementPercentage}%`],
        ['Fully Paid Bills', analytics.fullyPaidBills],
        ['Unsettled Bills', analytics.unsettledBills],
        [],
        ['BILL REPORT'],
        ...billRows,
        [],
        ['MEMBER CONTRIBUTIONS'],
        ...memberRows,
        [],
        ['PAYMENT RECORDS'],
        ...paymentRows,
      ])
  }
}

// Download the generated CSV file
export function downloadExpenseReport(
  homeName: string,
  bills: Bill[],
  members: Member[],
  reportType: ReportType,
): void {
  const csv = generateExpenseReport(homeName, bills, members, reportType)

  const blob = new Blob(['\uFEFF', csv], {
    type: 'text/csv;charset=utf-8;',
  })

  const url = URL.createObjectURL(blob)

  const date = new Date().toISOString().slice(0, 10)

  const filename = `splitshare-${sanitizeFilename(homeName)}-${reportType}-${date}.csv`

  const link = document.createElement('a')

  link.href = url
  link.download = filename

  document.body.appendChild(link)

  try {
    link.click()
  } finally {
    link.remove()

    window.setTimeout(() => {
      URL.revokeObjectURL(url)
    }, 1000)
  }
}

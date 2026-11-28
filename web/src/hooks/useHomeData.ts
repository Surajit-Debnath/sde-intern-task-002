import { useCallback, useEffect, useState } from 'react'
import { api } from '../services/api'
import type { Balance, Bill, Member, Share } from '../types'

interface HomeData {
  homeId: string
  members: Member[]
  bills: Bill[]
  balances: Balance[]
}

export function useHomeData(homeId: string) {
  const [data, setData] = useState<HomeData | null>(null)
  const [loading, setLoading] = useState(false)
  const [failure, setFailure] = useState<{
    homeId: string
    message: string
  } | null>(null)

  const [revision, setRevision] = useState(0)

  const refresh = useCallback(() => {
    setRevision((previous) => previous + 1)
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: revision intentionally triggers a fresh request
  useEffect(() => {
    if (!homeId) {
      setData(null)
      setFailure(null)
      setLoading(false)
      return
    }

    let active = true

    setLoading(true)
    setFailure(null)

    Promise.all([api.getMembers(homeId), api.getBills(homeId), api.getBalances(homeId)])
      .then(([membersData, billsData, balancesData]) => {
        if (!active) return

        setData({
          homeId,
          members: membersData.members,
          bills: billsData.bills,
          balances: balancesData.balances,
        })
      })
      .catch((err: unknown) => {
        if (!active) return

        setFailure({
          homeId,
          message: err instanceof Error ? err.message : 'Failed to load home data',
        })
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [homeId, revision])

  const current = data?.homeId === homeId ? data : null
  const error = failure?.homeId === homeId ? failure.message : ''

  const members = current?.members ?? []
  const bills = current?.bills ?? []
  const balances = current?.balances ?? []

  const totalOutstanding = balances.reduce((total, balance) => total + balance.outstandingCents, 0)
  function applyPayment(billId: string, paidShare: Share) {
    if (paidShare.paidAt === null) return

    setData((previous) => {
      if (!previous || previous.homeId !== homeId) {
        return previous
      }

      const bill = previous.bills.find((item) => item.id === billId)

      const oldShare = bill?.shares.find((share) => share.id === paidShare.id)

      // Prevent duplicate balance deductions
      if (!oldShare || oldShare.paidAt !== null) {
        return previous
      }

      return {
        ...previous,

        bills: previous.bills.map((item) =>
          item.id === billId
            ? {
                ...item,
                shares: item.shares.map((share) => (share.id === paidShare.id ? paidShare : share)),
              }
            : item,
        ),

        balances: previous.balances.map((balance) =>
          balance.memberId === paidShare.memberId
            ? {
                ...balance,
                outstandingCents: Math.max(0, balance.outstandingCents - oldShare.amountCents),
              }
            : balance,
        ),
      }
    })
  }
  return {
    members,
    bills,
    balances,
    totalOutstanding,
    loading: Boolean(homeId) && (loading || (!current && !error)),
    error,
    refresh,
    applyPayment,
  }
}

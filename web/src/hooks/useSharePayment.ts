import { useRef, useState } from 'react'
import { api } from '../services/api'
import type { Share } from '../types'

export function useSharePayment() {
  const idempotencyKeys = useRef(new Map<string, string>())

  const pendingRequests = useRef(new Set<string>())

  const [payingShares, setPayingShares] = useState<Set<string>>(new Set())

  const [paymentErrors, setPaymentErrors] = useState<Record<string, string>>({})

  async function payShare(billId: string, shareId: string): Promise<Share | null> {
    const requestId = `${billId}:${shareId}`

    // Prevent duplicate requests
    if (pendingRequests.current.has(requestId)) {
      return null
    }

    pendingRequests.current.add(requestId)

    // Reuse the same key when retrying
    let idempotencyKey = idempotencyKeys.current.get(requestId)

    if (!idempotencyKey) {
      idempotencyKey = crypto.randomUUID()

      idempotencyKeys.current.set(requestId, idempotencyKey)
    }

    setPayingShares((previous) => {
      const next = new Set(previous)
      next.add(shareId)
      return next
    })

    setPaymentErrors((previous) => ({
      ...previous,
      [shareId]: '',
    }))

    try {
      const share = await api.payShare(billId, shareId, idempotencyKey)

      return share
    } catch (error) {
      setPaymentErrors((previous) => ({
        ...previous,
        [shareId]: error instanceof Error ? error.message : 'Failed to record payment',
      }))

      return null
    } finally {
      pendingRequests.current.delete(requestId)

      setPayingShares((previous) => {
        const next = new Set(previous)
        next.delete(shareId)
        return next
      })
    }
  }

  function isPaying(shareId: string): boolean {
    return payingShares.has(shareId)
  }

  function getPaymentError(shareId: string): string {
    return paymentErrors[shareId] ?? ''
  }

  return {
    payShare,
    isPaying,
    getPaymentError,
    isBusy: payingShares.size > 0,
  }
}

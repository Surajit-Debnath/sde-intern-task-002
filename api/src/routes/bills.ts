import { Hono } from 'hono'
import type { PaymentShare, Share } from '../types'

const bills = new Hono<{ Bindings: Env }>()

bills.post('/:billId/shares/:shareId/pay', async (c) => {
  const billId = c.req.param('billId')
  const shareId = c.req.param('shareId')
  const key = c.req.header('Idempotency-Key')
  const db = c.env.DB

  // 1. Validate idempotency key
  if (!key || key.trim().length === 0) {
    return c.json({ error: 'Idempotency-Key is required' }, 400)
  }

  // 2. Attempt an atomic payment
  const paidAt = new Date().toISOString()

  await db
    .prepare(
      `UPDATE shares
       SET paid_at = ?, idempotency_key = ?
       WHERE id = ?
       AND bill_id = ?
       AND paid_at IS NULL`,
    )
    .bind(paidAt, key, shareId, billId)
    .run()

  // 3. Retrieve the current state of the share
  const share = await db
    .prepare(
      `SELECT
         id,
         member_id AS memberId,
         amount_cents AS amountCents,
         paid_at AS paidAt,
         idempotency_key AS idempotencyKey
       FROM shares
       WHERE id = ? AND bill_id = ?`,
    )
    .bind(shareId, billId)
    .first<PaymentShare>()

  // 4. Check whether the share exists
  if (!share) {
    return c.json({ error: 'Bill or share not found' }, 404)
  }

  // 5. Reject payment with a different key
  if (share.idempotencyKey !== key) {
    return c.json({ error: 'Share is already paid' }, 409)
  }

  // 6. Return the original payment result
  const response: Share = {
    id: share.id,
    memberId: share.memberId,
    amountCents: share.amountCents,
    paidAt: share.paidAt,
  }

  return c.json(response, 200)
})

export default bills

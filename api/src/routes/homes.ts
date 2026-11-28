import { Hono } from 'hono'
import type { Balance, Bill, Home, Member, Share } from '../types'
import { splitBill } from '../utils/split'
import { isNonEmptyString, isPositiveInteger, isRecord } from '../utils/validation'
export type Env = {
  DB: D1Database
  GEMINI_API_KEY?: string
  GEMINI_MODEL?: string
}

const homes = new Hono<{ Bindings: Env }>()

// Create a home
homes.post('/', async (c) => {
  const body: unknown = await c.req.json().catch(() => null)

  if (!isRecord(body) || !isNonEmptyString(body.name)) {
    return c.json({ error: 'Valid name is required' }, 400)
  }

  const id = crypto.randomUUID()
  const name = body.name.trim()

  await c.env.DB.prepare('INSERT INTO homes (id, name) VALUES (?, ?)').bind(id, name).run()

  return c.json({ id, name }, 201)
})

// Add a member to a home
homes.post('/:homeId/members', async (c) => {
  const homeId = c.req.param('homeId')

  const home = await c.env.DB.prepare('SELECT id FROM homes WHERE id = ?')
    .bind(homeId)
    .first<{ id: string }>()

  if (!home) {
    return c.json({ error: 'Home not found' }, 404)
  }

  const body: unknown = await c.req.json().catch(() => null)

  if (!isRecord(body) || !isNonEmptyString(body.name)) {
    return c.json({ error: 'Valid name is required' }, 400)
  }

  const id = crypto.randomUUID()
  const name = body.name.trim()

  await c.env.DB.prepare(`INSERT INTO members (id, home_id, name) VALUES (?, ?, ?)`)
    .bind(id, homeId, name)
    .run()

  return c.json({ id, homeId, name }, 201)
})

homes.post('/:homeId/bills', async (c) => {
  const homeId = c.req.param('homeId')
  const db = c.env.DB

  // 1. Check if the home exists
  const home = await db
    .prepare('SELECT id FROM homes WHERE id = ?')
    .bind(homeId)
    .first<{ id: string }>()

  if (!home) {
    return c.json({ error: 'Home not found' }, 404)
  }

  // 2. Validate request body
  const body: unknown = await c.req.json().catch(() => null)

  if (!isRecord(body)) {
    return c.json({ error: 'Invalid request body' }, 400)
  }

  if (!isPositiveInteger(body.totalCents)) {
    return c.json({ error: 'Total must be a positive whole number' }, 422)
  }

  if (!isNonEmptyString(body.title)) {
    return c.json({ error: 'Valid title is required' }, 400)
  }

  const title = body.title.trim()
  const totalCents = body.totalCents

  // 3. Retrieve members in joining order
  const { results: members } = await db
    .prepare(
      `SELECT id, name FROM members
       WHERE home_id = ?
       ORDER BY join_order ASC`,
    )
    .bind(homeId)
    .all<Member>()

  if (members.length === 0) {
    return c.json({ error: 'Home has no members' }, 422)
  }

  // 4. Calculate individual shares
  const amounts = splitBill(totalCents, members.length)
  const billId = crypto.randomUUID()

  const shares: Share[] = members.map((member, index) => {
    const amountCents = amounts[index]

    if (amountCents === undefined) {
      throw new Error('Share calculation failed')
    }

    return {
      id: crypto.randomUUID(),
      memberId: member.id,
      amountCents,
      paidAt: null,
    }
  })

  // 5. Prepare bill insertion
  const billStatement = db
    .prepare(
      `INSERT INTO bills (id, home_id, title, total_cents)
       VALUES (?, ?, ?, ?)`,
    )
    .bind(billId, homeId, title, totalCents)

  // 6. Prepare share insertions
  const shareStatements = shares.map((share) =>
    db
      .prepare(
        `INSERT INTO shares
         (id, bill_id, member_id, amount_cents)
         VALUES (?, ?, ?, ?)`,
      )
      .bind(share.id, billId, share.memberId, share.amountCents),
  )

  // 7. Execute all insertions atomically
  await db.batch([billStatement, ...shareStatements])

  // 8. Return the created bill
  const bill: Bill = {
    id: billId,
    homeId,
    title,
    totalCents,
    shares,
  }

  return c.json(bill, 201)
})

homes.get('/:homeId/balances', async (c) => {
  const homeId = c.req.param('homeId')
  const db = c.env.DB

  // 1. Check whether the home exists
  const home = await db
    .prepare('SELECT id FROM homes WHERE id = ?')
    .bind(homeId)
    .first<{ id: string }>()

  if (!home) {
    return c.json({ error: 'Home not found' }, 404)
  }

  // 2. Calculate outstanding balances
  const { results: balances } = await db
    .prepare(
      `SELECT
         m.id AS memberId,
         m.name,
         COALESCE(SUM(s.amount_cents), 0)
           AS outstandingCents
       FROM members m
       LEFT JOIN shares s
         ON s.member_id = m.id
         AND s.paid_at IS NULL
       WHERE m.home_id = ?
       GROUP BY m.id, m.name, m.join_order
       ORDER BY m.join_order ASC`,
    )
    .bind(homeId)
    .all<Balance>()

  // 3. Return balances
  return c.json({ balances }, 200)
})

//extra api for frontend
homes.get('/', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT id, name FROM homes ORDER BY name, id',
  ).all<Home>()

  return c.json({ homes: results }, 200)
})

homes.get('/:homeId', async (c) => {
  const homeId = c.req.param('homeId')

  const home = await c.env.DB.prepare('SELECT id, name FROM homes WHERE id = ?')
    .bind(homeId)
    .first<Home>()

  if (!home) {
    return c.json({ error: 'Home not found' }, 404)
  }

  return c.json(home, 200)
})

homes.get('/:homeId/members', async (c) => {
  const homeId = c.req.param('homeId')
  const db = c.env.DB

  const home = await db.prepare('SELECT id FROM homes WHERE id = ?').bind(homeId).first<Home>()

  if (!home) {
    return c.json({ error: 'Home not found' }, 404)
  }

  const { results: members } = await db
    .prepare(
      `SELECT id, name
       FROM members
       WHERE home_id = ?
       ORDER BY join_order ASC`,
    )
    .bind(homeId)
    .all<Member>()

  return c.json({ members }, 200)
})

homes.get('/:homeId/bills', async (c) => {
  const homeId = c.req.param('homeId')
  const db = c.env.DB

  const home = await db.prepare('SELECT id FROM homes WHERE id = ?').bind(homeId).first<Home>()

  if (!home) {
    return c.json({ error: 'Home not found' }, 404)
  }

  const { results: bills } = await db
    .prepare(
      `SELECT
         id,
         home_id AS homeId,
         title,
         total_cents AS totalCents
       FROM bills
       WHERE home_id = ?
       ORDER BY rowid ASC`,
    )
    .bind(homeId)
    .all<Omit<Bill, 'shares'>>()

  const { results: shares } = await db
    .prepare(
      `SELECT
         s.id,
         s.bill_id AS billId,
         s.member_id AS memberId,
         s.amount_cents AS amountCents,
         s.paid_at AS paidAt
       FROM shares s
       JOIN bills b ON b.id = s.bill_id
       JOIN members m ON m.id = s.member_id
       WHERE b.home_id = ?
       ORDER BY m.join_order ASC`,
    )
    .bind(homeId)
    .all<Share & { billId: string }>()

  const sharesByBill = new Map<string, Share[]>()

  for (const { billId, ...share } of shares) {
    const existing = sharesByBill.get(billId) ?? []

    existing.push(share)
    sharesByBill.set(billId, existing)
  }

  const response: Bill[] = bills.map((bill) => ({
    ...bill,
    shares: sharesByBill.get(bill.id) ?? [],
  }))

  return c.json({ bills: response }, 200)
})

homes.delete('/:homeId', async (c) => {
  const homeId = c.req.param('homeId')
  const db = c.env.DB

  const results = await db.batch([
    // Delete all shares associated with the home
    db
      .prepare(`
        DELETE FROM shares
        WHERE bill_id IN (
          SELECT id FROM bills
          WHERE home_id = ?
        )
      `)
      .bind(homeId),

    // Delete all bills associated with the home
    db
      .prepare(`
        DELETE FROM bills
        WHERE home_id = ?
      `)
      .bind(homeId),

    // Delete all members associated with the home
    db
      .prepare(`
        DELETE FROM members
        WHERE home_id = ?
      `)
      .bind(homeId),

    // Finally, delete the home
    db
      .prepare(`
        DELETE FROM homes
        WHERE id = ?
      `)
      .bind(homeId),
  ])

  const deletedHome = results[3]

  if (!deletedHome?.meta.changes) {
    return c.json({ error: 'Home not found' }, 404)
  }

  return c.json(
    {
      message: 'Home deleted successfully',
      id: homeId,
    },
    200,
  )
})

export default homes

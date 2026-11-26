import { Hono } from 'hono'
import { isNonEmptyString, isRecord } from '../utils/validation'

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

export default homes

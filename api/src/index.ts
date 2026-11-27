import { Hono } from 'hono'
import bills from './routes/bills'
import homes from './routes/homes'

const app = new Hono<{ Bindings: Env }>()
app.get('/api/health', (c) => {
  return c.json({ status: 'ok' })
})

app.route('/api/homes', homes)
app.route('/api/bills', bills)
app.notFound((c) => {
  return c.json({ error: 'Route not found' }, 404)
})
app.onError((err, c) => {
  console.error(err)

  return c.json({ error: 'Internal server error' }, 500)
})

export default app

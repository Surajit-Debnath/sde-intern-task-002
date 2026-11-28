import { Hono } from 'hono'
import { cors } from 'hono/cors'
import bills from './routes/bills'
import homes from './routes/homes'
import ocr from './routes/ocr'
import type { Bindings } from './types'

const app = new Hono<{ Bindings: Bindings }>()

app.use(
  '/api/*',
  cors({
    origin: [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:4173',
      'https://splitshare-eg7.pages.dev',
      'https://e9ddc985.splitshare-eg7.pages.dev',
    ],
    allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Idempotency-Key'],
    maxAge: 86400,
  }),
)

app.get('/api/health', (c) => {
  return c.json({ status: 'ok' })
})

app.route('/api/homes', homes)
app.route('/api/bills', bills)
app.route('/api/ocr', ocr)

app.notFound((c) => {
  return c.json({ error: 'Route not found' }, 404)
})

app.onError((err, c) => {
  console.error(err)

  return c.json({ error: 'Internal server error' }, 500)
})

export default app

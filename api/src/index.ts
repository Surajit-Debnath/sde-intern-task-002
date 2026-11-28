import { Hono } from 'hono'
import { cors } from 'hono/cors'
import bills from './routes/bills'
import homes from './routes/homes'
import ocr from './routes/ocr'
import type { Bindings } from './types'

const app = new Hono<{ Bindings: Bindings }>()

// CORS configuration
app.use(
  '/api/*',
  cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Idempotency-Key'],
    maxAge: 86400,
  }),
)

// Health check
app.get('/api/health', (c) => {
  return c.json({ status: 'ok' })
})

// Register routes
app.route('/api/homes', homes)
app.route('/api/bills', bills)
app.route('/api/ocr', ocr)

// Handle unknown routes
app.notFound((c) => {
  return c.json({ error: 'Route not found' }, 404)
})

// Global error handler
app.onError((err, c) => {
  console.error(err)

  return c.json({ error: 'Internal server error' }, 500)
})

export default app

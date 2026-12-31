import { Hono } from 'hono'

const app = new Hono()

app.get('/', (c) => c.json({ name: 'cordon-api' }))

export default app

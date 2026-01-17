import { Hono } from 'hono'
import { z } from 'zod'


// ===== Schema =====
const InsuranceSchema = z.object({
  InsuranceID: z.string().min(1, 'InsuranceID ห้ามว่าง'),
  CompanyName: z.string().min(3, 'ชื่อบริษัทอย่างน้อย 3 ตัวอักษร'),
  Contact: z.string().min(3, 'ชื่อผู้ติดต่ออย่างน้อย 3 ตัวอักษร'),
  Email: z.string().email({ message: 'รูปแบบ Email ไม่ถูกต้อง' }),
  Phone: z.string().min(9, 'เบอร์โทรไม่ถูกต้อง'),
  Address: z.string().min(5, 'ที่อยู่อย่างน้อย 5 ตัวอักษร')
})

// ✅ ต้อง omit ก่อน แล้วค่อย partial
const InsuranceUpdateSchema = InsuranceSchema
  .omit({ InsuranceID: true })
  .partial()

type Insurance = z.infer<typeof InsuranceSchema>

// ===== In-memory storage =====
const insurances = new Map<string, Insurance>()

// ===== Routes =====
const InsuranceRoutes = new Hono()

InsuranceRoutes.get('/', (c) =>
  c.text('Insurance API (Hono + Node)')
)

// ===== CREATE =====
InsuranceRoutes.post('/api/v1/insurances', async (c) => {
  const body = await c.req.json().catch(() => null)
  const parsed = InsuranceSchema.safeParse(body)
  if (!parsed.success) {
    return c.json({ error: parsed.error.flatten() }, 400)
  }

  const insurance = parsed.data
  if (insurances.has(insurance.InsuranceID)) {
    return c.json({ error: 'InsuranceID already exists' }, 409)
  }

  insurances.set(insurance.InsuranceID, insurance)
  return c.json({ data: insurance }, 201)
})

// ===== READ ALL =====
InsuranceRoutes.get('/api/v1/insurances', (c) => {
  return c.json({ data: Array.from(insurances.values()) })
})

// ===== READ ONE =====
InsuranceRoutes.get('/api/v1/insurances/:insuranceId', (c) => {
  const id = c.req.param('insuranceId')
  const insurance = insurances.get(id)
  if (!insurance) {
    return c.json({ error: 'NotFound' }, 404)
  }
  return c.json({ data: insurance })
})

// ===== UPDATE (PUT) =====
InsuranceRoutes.put('/api/v1/insurances/:insuranceId', async (c) => {
  const id = c.req.param('insuranceId')
  if (!insurances.has(id)) {
    return c.json({ error: 'NotFound' }, 404)
  }

  const body = await c.req.json().catch(() => null)
  const PutSchema = InsuranceSchema.omit({ InsuranceID: true })
  const parsed = PutSchema.safeParse(body)
  if (!parsed.success) {
    return c.json({ error: parsed.error.flatten() }, 400)
  }

  const updated: Insurance = { InsuranceID: id, ...parsed.data }
  insurances.set(id, updated)
  return c.json({ data: updated })
})

// ===== UPDATE (PATCH) =====
InsuranceRoutes.patch('/api/v1/insurances/:insuranceId', async (c) => {
  const id = c.req.param('insuranceId')
  const existing = insurances.get(id)
  if (!existing) {
    return c.json({ error: 'NotFound' }, 404)
  }

  const body = await c.req.json().catch(() => null)
  const parsed = InsuranceUpdateSchema.safeParse(body)
  if (!parsed.success) {
    return c.json({ error: parsed.error.flatten() }, 400)
  }

  const updated: Insurance = {
    ...existing,
    ...parsed.data,
    InsuranceID: id
  }

  insurances.set(id, updated)
  return c.json({ data: updated })
})

// ===== DELETE =====
InsuranceRoutes.delete('/api/v1/insurances/:insuranceId', (c) => {
  const id = c.req.param('insuranceId')
  if (!insurances.has(id)) {
    return c.json({ error: 'NotFound' }, 404)
  }

  insurances.delete(id)
  return c.json({ message: 'deleted' })
})

export default InsuranceRoutes;

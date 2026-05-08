function ensureConfig() {
  const missing = ['ODOO_URL', 'ODOO_DB', 'ODOO_API_KEY'].filter((key) => !process.env[key])

  if (missing.length) {
    throw new Error(`Missing Odoo configuration: ${missing.join(', ')}`)
  }
}

export async function odooCall(model, method, payload = {}) {
  ensureConfig()
  const odooUrl = process.env.ODOO_URL
  const odooDb = process.env.ODOO_DB
  const odooApiKey = process.env.ODOO_API_KEY

  const response = await fetch(`${odooUrl}/json/2/${model}/${method}`, {
    method: 'POST',
    headers: {
      Authorization: `bearer ${odooApiKey}`,
      'X-Odoo-Database': odooDb,
      'Content-Type': 'application/json',
      'User-Agent': 'ESAL Utility CRM Frontend',
    },
    body: JSON.stringify(payload),
  })

  const raw = await response.text()
  const data = raw ? JSON.parse(raw) : null

  if (!response.ok) {
    const message =
      data?.message ||
      data?.error ||
      data?.arguments?.[0] ||
      `Odoo request failed for ${model}.${method}`
    throw new Error(message)
  }

  return data
}

export function searchRead(model, payload = {}) {
  return odooCall(model, 'search_read', payload)
}

export function read(model, ids, fields = []) {
  return odooCall(model, 'read', { ids, fields })
}

export function create(model, vals) {
  return odooCall(model, 'create', { vals_list: [vals] })
}

export function write(model, ids, vals) {
  return odooCall(model, 'write', { ids, vals })
}

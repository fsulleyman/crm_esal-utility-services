const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ''

function buildUrl(path) {
  if (!apiBaseUrl) {
    return path
  }

  return `${apiBaseUrl.replace(/\/$/, '')}${path}`
}

async function request(path, options = {}) {
  const response = await fetch(buildUrl(path), {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
    ...options,
  })

  const contentType = response.headers.get('content-type') ?? ''
  const raw = await response.text()
  let payload = raw

  if (contentType.includes('application/json')) {
    try {
      payload = JSON.parse(raw)
    } catch {
      payload = { error: raw.slice(0, 160) || 'Invalid JSON response from server' }
    }
  }

  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload?.error ? payload.error : raw.slice(0, 160) || 'Request failed'
    throw new Error(message)
  }

  return payload
}

export async function getCustomers() {
  return request('/api/customers')
}

export async function getCustomerByMeterNumber(meterNumber) {
  const query = encodeURIComponent(meterNumber)
  return request(`/api/customers/by-meter/${query}`)
}

export async function authenticateCustomer(identifier) {
  const query = new URLSearchParams({ identifier })
  return request(`/api/customers/lookup?${query.toString()}`)
}

export async function createTicket(payload) {
  const body = {
    ...payload,
    photo: payload.photo ? { name: payload.photo.name } : null,
  }

  return request('/api/tickets', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export async function getTickets() {
  return request('/api/tickets')
}

export async function getTicketByReference(reference) {
  const query = encodeURIComponent(reference)
  return request(`/api/tickets/reference/${query}`)
}

export async function updateTicketStatus(reference, updates) {
  const query = encodeURIComponent(reference)
  return request(`/api/tickets/reference/${query}/status`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  })
}

export async function getTechnicianJobs() {
  return request('/api/technician-jobs')
}

export async function updateTechnicianJob(jobId, updates) {
  const query = encodeURIComponent(jobId)
  return request(`/api/technician-jobs/${query}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  })
}

export async function getInventoryItems() {
  return request('/api/inventory-items')
}

export async function getSLAMetrics() {
  return request('/api/sla-metrics')
}

export async function getSLARules() {
  return request('/api/sla-rules')
}

export async function getOutageGroups() {
  return request('/api/outage-groups')
}

export async function submitTicketFeedback(reference, payload) {
  const query = encodeURIComponent(reference)
  return request(`/api/tickets/reference/${query}/feedback`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function uploadEvidence(ticketReference, kind, file, label = '') {
  const formData = new FormData()
  formData.append('ticketReference', ticketReference)
  formData.append('kind', kind)
  formData.append('label', label)
  formData.append('file', file)

  const response = await fetch(buildUrl('/api/uploads/evidence'), {
    method: 'POST',
    body: formData,
  })

  const raw = await response.text()
  let payload = raw

  try {
    payload = JSON.parse(raw)
  } catch {
    payload = { error: raw.slice(0, 160) || 'Upload failed' }
  }

  if (!response.ok) {
    throw new Error(payload.error || 'Upload failed')
  }

  return payload
}

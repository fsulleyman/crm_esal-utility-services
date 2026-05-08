import dotenv from 'dotenv'
import express from 'express'
import fs from 'fs'
import multer from 'multer'
import path from 'path'
import {
  buildTechniciansByName,
  findCustomerMatch,
  fromReference,
  isLikelyCustomer,
  mapCustomer,
  mapInventoryItem,
  mapTechnician,
  mapTechnicianJob,
  mapTicket,
  statusToStageName,
} from './mappers.js'
import { create, read, searchRead, write } from './odooClient.js'
import {
  buildAssignmentMessage,
  buildResolutionMessage,
  buildTicketLoggedMessage,
  getCategoryFamily,
  getSlaPolicy,
  outageLikeCategories,
  slaMatrix,
} from './utilityConfig.js'
import { readRuntimeStore, updateRuntimeStore } from './runtimeStore.js'

dotenv.config()
dotenv.config({ path: '.env.local', override: true })

const app = express()
const port = Number(process.env.PORT || 3001)
const uploadDir = path.join(process.cwd(), 'server', 'uploads')
const distDir = path.join(process.cwd(), 'dist')
const indexHtmlPath = path.join(distDir, 'index.html')

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

const storage = multer.diskStorage({
  destination: (_request, _file, callback) => callback(null, uploadDir),
  filename: (_request, file, callback) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')
    callback(null, `${Date.now()}-${safeName}`)
  },
})
const upload = multer({ storage })

app.use(express.json({ limit: '5mb' }))
app.use('/uploads', express.static(uploadDir))

const partnerFields = ['id', 'name', 'display_name', 'phone', 'email', 'city', 'street', 'type']
const employeeFields = ['id', 'name', 'job_title', 'mobile_phone', 'work_email', 'department_id']
const ticketFields = [
  'id',
  'name',
  'partner_name',
  'partner_id',
  'partner_phone',
  'team_id',
  'stage_id',
  'priority',
  'user_id',
  'create_date',
  'write_date',
  'sla_deadline',
  'description',
]
const productFields = ['id', 'name', 'display_name', 'qty_available', 'default_code', 'categ_id', 'type']

const teamMap = {
  Outage: 'ESAL Field Operations',
  'Area Outage': 'ESAL Field Operations',
  'Low Voltage': 'ESAL Field Operations',
  'Low Voltage Complaint': 'ESAL Field Operations',
  'Billing Complaint': 'ESAL Billing Support',
  'Billing Dispute': 'ESAL Billing Support',
  'Prepaid Token Failed': 'ESAL Metering Team',
  'Faulty Meter': 'ESAL Metering Team',
  Reconnection: 'ESAL Customer Service',
  'Reconnection Request': 'ESAL Customer Service',
  'Illegal Connection': 'ESAL Field Operations',
  'Transformer Fault': 'ESAL Field Operations',
  'New Connection': 'ESAL Customer Service',
}

const teamVehicles = {
  'ESAL Metering Team': 'MET-VEH-01',
  'ESAL Billing Support': 'BIL-VEH-01',
  'ESAL Customer Service': 'CSR-DESK-01',
  'ESAL Field Operations': 'OPS-VEH-03',
}

function sanitizeHtmlText(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function buildCustomerSummary(customer) {
  return {
    odooId: customer?.odooId ?? null,
    name: customer?.name ?? 'Portal Customer',
    meterNumber: customer?.meterNumber ?? null,
    accountNumber: customer?.accountNumber ?? null,
    phoneNumber: customer?.phoneNumber ?? '',
    district: customer?.district ?? 'Unknown',
    transformerId: customer?.transformerId ?? 'Unknown',
  }
}

function makeCommunicationEntry({ at = new Date().toISOString(), channel = 'SMS', direction = 'outbound', template, message }) {
  return {
    id: `${template}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at,
    channel,
    direction,
    template,
    message,
  }
}

function dedupeLinkedCustomers(customers) {
  const seen = new Set()
  const result = []

  for (const customer of customers) {
    const key = customer.odooId ?? customer.meterNumber ?? customer.phoneNumber ?? customer.name
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    result.push(customer)
  }

  return result
}

function appendCommunication(meta, entry) {
  meta.communications = [...(meta.communications ?? []), entry]
}

function isTicketOpen(ticket) {
  return !['Resolved', 'Cancelled'].includes(ticket.status)
}

async function getPartners() {
  const partners = await searchRead('res.partner', {
    domain: [],
    fields: partnerFields,
    limit: 200,
    order: 'id desc',
  })

  return partners.filter((partner) => partner.type === 'contact')
}

async function getCustomersMapped() {
  const partners = await getPartners()
  return partners.filter(isLikelyCustomer).map(mapCustomer)
}

async function getEmployeesMapped() {
  const employees = await searchRead('hr.employee', {
    domain: [],
    fields: employeeFields,
    limit: 100,
    order: 'id desc',
  })

  return employees.map(mapTechnician)
}

async function getTicketsMapped() {
  const [partners, employees, tickets] = await Promise.all([
    getPartners(),
    searchRead('hr.employee', {
      domain: [],
      fields: employeeFields,
      limit: 100,
      order: 'id desc',
    }),
    searchRead('helpdesk.ticket', {
      domain: [],
      fields: ticketFields,
      limit: 200,
      order: 'id desc',
    }),
  ])

  const store = readRuntimeStore()
  const customers = partners.filter(isLikelyCustomer).map(mapCustomer)
  const customersById = new Map(customers.map((customer) => [customer.odooId, customer]))

  return tickets.map((ticket) => mapTicket(ticket, customersById, employees, store.ticketMeta[ticket.id] ?? {}))
}

async function getStageIdByStatus(status) {
  const stageName = statusToStageName(status)
  const stages = await searchRead('helpdesk.stage', {
    domain: [['name', '=', stageName]],
    fields: ['id', 'name'],
    limit: 1,
  })

  return stages[0]?.id ?? null
}

function getAssignedTeamForCategory(category) {
  return teamMap[category] ?? 'ESAL Customer Service'
}

function buildDescription(requestBody, customer, slaPolicy) {
  return [
    requestBody.description,
    requestBody.subCategory ? `Sub-category: ${requestBody.subCategory}` : null,
    requestBody.location ? `Location: ${requestBody.location}` : null,
    requestBody.district ? `District: ${requestBody.district}` : null,
    requestBody.channel ? `Channel: ${requestBody.channel}` : null,
    requestBody.meterNumber ? `Meter Number: ${requestBody.meterNumber}` : null,
    requestBody.phoneNumber ? `Phone Number: ${requestBody.phoneNumber}` : null,
    customer?.accountNumber ? `Account Number: ${customer.accountNumber}` : null,
    customer?.transformerId ? `Transformer ID: ${customer.transformerId}` : null,
    customer?.gpsCoords ? `GPS: ${customer.gpsCoords}` : null,
    requestBody.preferredContactMethod
      ? `Preferred Contact Method: ${requestBody.preferredContactMethod}`
      : null,
    `SLA Policy: ${slaPolicy.category} - ${slaPolicy.hoursToResolve} hours (${slaPolicy.serviceZone})`,
    requestBody.photo?.name ? `Uploaded Photo: ${requestBody.photo.name}` : null,
  ]
    .filter(Boolean)
    .map((line) => `<p>${sanitizeHtmlText(line)}</p>`)
    .join('')
}

function buildInitialTicketMeta(ticket, requestBody, customer, assignedTeam, slaPolicy, groupId = null) {
  const linkedCustomers = customer ? [buildCustomerSummary(customer)] : []
  const channel = requestBody.channel ?? 'Customer Portal'
  const meta = {
    subCategory: requestBody.subCategory ?? ticket.subCategory ?? requestBody.category,
    channel,
    loggedBy: requestBody.loggedBy ?? channel,
    preferredContactMethod: requestBody.preferredContactMethod ?? 'Phone Call',
    photoName: requestBody.photo?.name ?? null,
    linkedCustomers,
    groupId,
    categoryFamily: getCategoryFamily(ticket.category),
    teamVehicle: teamVehicles[assignedTeam] ?? 'Dispatch vehicle pending',
    materialsUsed: [],
    firstCallResolution: false,
  }

  meta.communications = [
    makeCommunicationEntry({
      at: ticket.createdAt,
      channel: requestBody.preferredContactMethod === 'WhatsApp' ? 'WhatsApp' : 'SMS',
      template: 'ticket_logged',
      message: buildTicketLoggedMessage(ticket),
    }),
    makeCommunicationEntry({
      at: ticket.createdAt,
      channel: 'SMS',
      template: 'assignment_notice',
      message: buildAssignmentMessage(ticket),
    }),
  ]

  meta.slaPolicy = slaPolicy
  return meta
}

function buildGroupedResponse(ticket, customer, preferredChannel) {
  return {
    ...ticket,
    groupedIntoExisting: true,
    groupedMessage: `Existing outage ticket on transformer ${ticket.transformerId} reused for this customer.`,
    linkedCustomersCount: ticket.linkedCustomersCount ?? 1,
    communicationLog: [
      ...(ticket.communicationLog ?? []),
      makeCommunicationEntry({
        channel: preferredChannel === 'WhatsApp' ? 'WhatsApp' : 'SMS',
        template: 'bulk_ticket_reused',
        message: `Your report has been attached to existing outage ticket ${ticket.reference}. Updates will follow automatically.`,
      }),
    ],
    latestTaggedCustomer: customer ? buildCustomerSummary(customer) : null,
  }
}

function findBulkCandidate(tickets, customer, category) {
  if (!customer?.transformerId || !outageLikeCategories.has(category)) {
    return null
  }

  const categoryFamily = getCategoryFamily(category)
  return tickets.find(
    (ticket) =>
      isTicketOpen(ticket) &&
      ticket.transformerId === customer.transformerId &&
      ticket.categoryFamily === categoryFamily,
  )
}

function buildGroupId(transformerId, sequence) {
  return `GRP-${String(transformerId).replace(/[^A-Z0-9]/gi, '').toUpperCase()}-${String(sequence).padStart(3, '0')}`
}

function ensureGroup(store, parentTicket, customer) {
  const existingMeta = store.ticketMeta[parentTicket.odooId] ?? {}

  if (existingMeta.groupId) {
    return existingMeta.groupId
  }

  const groupId = buildGroupId(customer.transformerId ?? 'UNKNOWN', store.nextGroupSequence)
  store.nextGroupSequence += 1
  store.outageGroups[groupId] = {
    groupId,
    parentTicketId: parentTicket.odooId,
    transformerId: customer.transformerId ?? 'Unknown',
    district: customer.district ?? 'Unknown',
    categoryFamily: parentTicket.categoryFamily,
    linkedCustomers: dedupeLinkedCustomers([
      ...(existingMeta.linkedCustomers ?? []),
      buildCustomerSummary(customer),
    ]),
    createdAt: new Date().toISOString(),
  }
  store.ticketMeta[parentTicket.odooId] = {
    ...existingMeta,
    groupId,
    categoryFamily: parentTicket.categoryFamily,
    linkedCustomers: store.outageGroups[groupId].linkedCustomers,
  }

  return groupId
}

function buildPublicUploadUrl(fileName) {
  return `/uploads/${fileName}`
}

function labelForEvidenceKind(kind) {
  return kind === 'customer' ? 'Customer' : kind === 'after' ? 'After' : 'Before'
}

app.get('/api/health', async (_request, response) => {
  response.json({ ok: true })
})

app.get('/api/customers', async (_request, response, next) => {
  try {
    response.json(await getCustomersMapped())
  } catch (error) {
    next(error)
  }
})

app.get('/api/customers/lookup', async (request, response, next) => {
  try {
    const customers = await getCustomersMapped()
    const customer = findCustomerMatch(customers, request.query.identifier)
    response.json(customer)
  } catch (error) {
    next(error)
  }
})

app.get('/api/customers/by-meter/:meterNumber', async (request, response, next) => {
  try {
    const customers = await getCustomersMapped()
    const customer = findCustomerMatch(customers, request.params.meterNumber)
    response.json(customer)
  } catch (error) {
    next(error)
  }
})

app.get('/api/tickets', async (_request, response, next) => {
  try {
    response.json(await getTicketsMapped())
  } catch (error) {
    next(error)
  }
})

app.get('/api/outage-groups', async (_request, response, next) => {
  try {
    const [tickets] = await Promise.all([getTicketsMapped()])
    const store = readRuntimeStore()
    const groups = Object.values(store.outageGroups).map((group) => {
      const ticket = tickets.find((entry) => entry.odooId === group.parentTicketId) ?? null
      return {
        groupId: group.groupId,
        transformerId: group.transformerId,
        district: group.district,
        categoryFamily: group.categoryFamily,
        linkedCustomers: group.linkedCustomers,
        linkedCustomersCount: group.linkedCustomers.length,
        parentTicketReference: ticket?.reference ?? null,
        parentTicketStatus: ticket?.status ?? null,
        parentTicketCategory: ticket?.category ?? null,
        serviceZone: ticket?.serviceZone ?? null,
        slaDeadline: ticket?.dueAt ?? null,
        assignedTeam: ticket?.assignedTeam ?? null,
        createdAt: group.createdAt,
      }
    })

    response.json(groups)
  } catch (error) {
    next(error)
  }
})

app.get('/api/tickets/reference/:reference', async (request, response, next) => {
  try {
    const referenceId = fromReference(request.params.reference)

    if (!referenceId) {
      response.json(null)
      return
    }

    const tickets = await getTicketsMapped()
    response.json(tickets.find((ticket) => ticket.odooId === referenceId) ?? null)
  } catch (error) {
    next(error)
  }
})

app.post('/api/tickets', async (request, response, next) => {
  try {
    const customers = await getCustomersMapped()
    const customer =
      findCustomerMatch(customers, request.body.meterNumber) ??
      findCustomerMatch(customers, request.body.phoneNumber) ??
      findCustomerMatch(customers, request.body.customerName)

    const currentTickets = await getTicketsMapped()
    const bulkCandidate = findBulkCandidate(currentTickets, customer, request.body.category)

    if (bulkCandidate) {
      updateRuntimeStore((store) => {
        const groupId = ensureGroup(store, bulkCandidate, customer)
        const meta = store.ticketMeta[bulkCandidate.odooId] ?? {}
        const linkedCustomers = dedupeLinkedCustomers([
          ...(meta.linkedCustomers ?? []),
          buildCustomerSummary(customer),
        ])

        meta.groupId = groupId
        meta.categoryFamily = bulkCandidate.categoryFamily
        meta.channel = meta.channel ?? request.body.channel ?? 'Customer Portal'
        meta.loggedBy = meta.loggedBy ?? request.body.channel ?? 'Customer Portal'
        meta.preferredContactMethod = request.body.preferredContactMethod ?? meta.preferredContactMethod ?? 'Phone Call'
        meta.linkedCustomers = linkedCustomers
        meta.teamVehicle = meta.teamVehicle ?? teamVehicles[bulkCandidate.assignedTeam] ?? 'OPS-VEH-03'
        meta.communications = [
          ...(meta.communications ?? []),
          makeCommunicationEntry({
            channel: request.body.preferredContactMethod === 'WhatsApp' ? 'WhatsApp' : 'SMS',
            template: 'bulk_ticket_reused',
            message: `Customer ${customer?.name ?? 'Unknown customer'} linked to existing outage ticket ${bulkCandidate.reference}.`,
          }),
        ]
        store.ticketMeta[bulkCandidate.odooId] = meta
        store.outageGroups[groupId].linkedCustomers = linkedCustomers
        return store
      })

      const updatedTickets = await getTicketsMapped()
      const fresh = updatedTickets.find((ticket) => ticket.odooId === bulkCandidate.odooId) ?? bulkCandidate
      response.status(200).json(buildGroupedResponse(fresh, customer, request.body.preferredContactMethod))
      return
    }

    const assignedTeam = getAssignedTeamForCategory(request.body.category)
    const teams = await searchRead('helpdesk.team', {
      domain: [['name', '=', assignedTeam]],
      fields: ['id', 'name'],
      limit: 1,
    })
    const slaPolicy = getSlaPolicy(request.body.category, customer?.district ?? request.body.district)
    const description = buildDescription(request.body, customer, slaPolicy)

    const createdResult = await create('helpdesk.ticket', {
      name: request.body.category,
      partner_id: customer?.odooId ?? false,
      partner_name: customer?.name ?? request.body.customerName ?? 'Portal Customer',
      partner_phone: customer?.phoneNumber ?? request.body.phoneNumber ?? '',
      description,
      team_id: teams[0]?.id ?? false,
      priority:
        request.body.category === 'Outage' || request.body.category === 'Transformer Fault'
          ? '2'
          : request.body.category === 'Prepaid Token Failed'
            ? '3'
            : '1',
    })
    const ticketId = Array.isArray(createdResult) ? createdResult[0] : createdResult
    const created = await read('helpdesk.ticket', [ticketId], ticketFields)
    const createdAt = new Date(created[0].create_date).toISOString()
    const provisionalTicket = {
      odooId: ticketId,
      reference: `ESAL-TK-${String(ticketId).padStart(4, '0')}`,
      category: request.body.category,
      categoryFamily: getCategoryFamily(request.body.category),
      createdAt,
      assignedTeam,
      technicianStatus: 'New by operations team',
      slaPolicy,
    }

    updateRuntimeStore((store) => {
      let groupId = null
      if (customer?.transformerId && outageLikeCategories.has(request.body.category)) {
        groupId = buildGroupId(customer.transformerId, store.nextGroupSequence)
        store.nextGroupSequence += 1
        store.outageGroups[groupId] = {
          groupId,
          parentTicketId: ticketId,
          transformerId: customer.transformerId,
          district: customer.district,
          categoryFamily: provisionalTicket.categoryFamily,
          linkedCustomers: customer ? [buildCustomerSummary(customer)] : [],
          createdAt,
        }
      }

      store.ticketMeta[ticketId] = buildInitialTicketMeta(
        provisionalTicket,
        request.body,
        customer,
        assignedTeam,
        slaPolicy,
        groupId,
      )

      return store
    })

    const tickets = await getTicketsMapped()
    const fresh = tickets.find((ticket) => ticket.odooId === ticketId) ?? null
    response.status(201).json(fresh)
  } catch (error) {
    next(error)
  }
})

app.patch('/api/tickets/reference/:reference/status', async (request, response, next) => {
  try {
    const referenceId = fromReference(request.params.reference)

    if (!referenceId) {
      response.status(404).json({ error: 'Ticket not found' })
      return
    }

    const stageId = await getStageIdByStatus(request.body.status)

    if (!stageId) {
      response.status(400).json({ error: 'No matching Odoo helpdesk stage found' })
      return
    }

    await write('helpdesk.ticket', [referenceId], { stage_id: stageId })

    const tickets = await getTicketsMapped()
    const fresh = tickets.find((ticket) => ticket.odooId === referenceId) ?? null

      if (fresh) {
        updateRuntimeStore((store) => {
          const meta = store.ticketMeta[referenceId] ?? {}
          appendCommunication(
            meta,
            request.body.status === 'Resolved'
              ? makeCommunicationEntry({
                  at: new Date().toISOString(),
                  channel: 'SMS',
                  template: 'resolution_notice',
                  message: buildResolutionMessage({ ...fresh, status: 'Resolved' }),
                })
              : makeCommunicationEntry({
                  at: new Date().toISOString(),
                  channel: 'Internal',
                  template: 'status_update',
                  message: `Ticket ${request.params.reference} moved to ${request.body.status}.`,
                }),
          )
          store.ticketMeta[referenceId] = meta
          return store
        })
    }

    const refreshedTickets = await getTicketsMapped()
    response.json(refreshedTickets.find((ticket) => ticket.odooId === referenceId) ?? fresh)
  } catch (error) {
    next(error)
  }
})

app.get('/api/technician-jobs', async (_request, response, next) => {
  try {
    const [tickets, technicians] = await Promise.all([getTicketsMapped(), getEmployeesMapped()])
    const techniciansByName = buildTechniciansByName(technicians)
    const jobs = tickets
      .filter((ticket) => ticket.status !== 'Resolved' && ticket.status !== 'Cancelled')
      .map((ticket) => mapTechnicianJob(ticket, techniciansByName))

    response.json(jobs)
  } catch (error) {
    next(error)
  }
})

app.patch('/api/technician-jobs/:jobId', async (request, response, next) => {
  try {
    const ticketId = fromReference(request.params.jobId.replace('JOB-', 'ESAL-TK-'))

    if (!ticketId) {
      response.status(404).json({ error: 'Job not found' })
      return
    }

    const stageId = await getStageIdByStatus(request.body.status)

    if (stageId) {
      await write('helpdesk.ticket', [ticketId], { stage_id: stageId })
    }

    updateRuntimeStore((store) => {
      const meta = store.ticketMeta[ticketId] ?? {}
      meta.materialsUsed = request.body.materialsUsed ?? meta.materialsUsed ?? []
      meta.resolutionComment = request.body.resolutionComment ?? meta.resolutionComment ?? null
      meta.teamVehicle = request.body.teamVehicle ?? meta.teamVehicle ?? null
      meta.firstCallResolution = request.body.firstCallResolution ?? meta.firstCallResolution ?? false
      meta.customerEvidence = meta.customerEvidence ?? []
      meta.beforeEvidence = request.body.beforeEvidence ?? meta.beforeEvidence ?? []
      meta.afterEvidence = request.body.afterEvidence ?? meta.afterEvidence ?? []
      meta.evidence = [...meta.customerEvidence, ...(meta.beforeEvidence ?? []), ...(meta.afterEvidence ?? [])]
      appendCommunication(
        meta,
        makeCommunicationEntry({
          channel: 'Internal',
          template: 'technician_status_update',
          message:
            request.body.status === 'Completed'
              ? `Technician completed job ${request.params.jobId}.`
              : `Technician updated job ${request.params.jobId} to ${request.body.status}.`,
        }),
      )
      store.ticketMeta[ticketId] = meta
      return store
    })

    const [tickets, technicians] = await Promise.all([getTicketsMapped(), getEmployeesMapped()])
    const techniciansByName = buildTechniciansByName(technicians)
    const ticket = tickets.find((entry) => entry.odooId === ticketId)

    response.json(ticket ? mapTechnicianJob(ticket, techniciansByName) : null)
  } catch (error) {
    next(error)
  }
})

app.post('/api/uploads/evidence', upload.single('file'), async (request, response, next) => {
  try {
    const referenceId = fromReference(request.body.ticketReference)

    if (!referenceId || !request.file) {
      response.status(400).json({ error: 'Ticket reference and file are required' })
      return
    }

    const kind = ['before', 'after', 'customer'].includes(request.body.kind) ? request.body.kind : 'before'
    const evidence = {
      id: `evidence-${Date.now()}`,
      kind,
      label: request.body.label ?? `${labelForEvidenceKind(kind)} evidence`,
      fileName: request.file.filename,
      originalName: request.file.originalname,
      url: buildPublicUploadUrl(request.file.filename),
      uploadedAt: new Date().toISOString(),
    }

    updateRuntimeStore((store) => {
      const meta = store.ticketMeta[referenceId] ?? {}
      meta.customerEvidence = meta.customerEvidence ?? []
      meta.beforeEvidence = meta.beforeEvidence ?? []
      meta.afterEvidence = meta.afterEvidence ?? []
      meta.evidence = meta.evidence ?? []

      if (kind === 'customer') {
        meta.customerEvidence.push(evidence)
      } else if (kind === 'before') {
        meta.beforeEvidence.push(evidence)
      } else {
        meta.afterEvidence.push(evidence)
      }

      meta.evidence = [...meta.customerEvidence, ...meta.beforeEvidence, ...meta.afterEvidence]
      appendCommunication(
        meta,
        makeCommunicationEntry({
          channel: 'Internal',
          template: 'evidence_uploaded',
          message: `${labelForEvidenceKind(kind)} evidence uploaded for ${request.body.ticketReference}.`,
        }),
      )
      store.ticketMeta[referenceId] = meta
      store.uploads = [...(store.uploads ?? []), evidence]
      return store
    })

    response.status(201).json(evidence)
  } catch (error) {
    next(error)
  }
})

app.get('/api/inventory-items', async (_request, response, next) => {
  try {
    const products = await searchRead('product.product', {
      domain: [],
      fields: productFields,
      limit: 100,
      order: 'id desc',
    })

    response.json(products.map(mapInventoryItem))
  } catch (error) {
    next(error)
  }
})

app.get('/api/sla-metrics', async (_request, response, next) => {
  try {
    const tickets = await getTicketsMapped()
    const total = tickets.length
    const open = tickets.filter((ticket) => ticket.status !== 'Resolved').length
    const resolved = tickets.filter((ticket) => ticket.status === 'Resolved').length
    const breached = tickets.filter(
      (ticket) => ticket.status !== 'Resolved' && new Date(ticket.dueAt).getTime() < Date.now(),
    ).length
    const resolvedOnTime = tickets.filter(
      (ticket) =>
        ticket.status === 'Resolved' &&
        ticket.resolvedAt &&
        new Date(ticket.resolvedAt).getTime() <= new Date(ticket.dueAt).getTime(),
    ).length
    const groupedOutages = new Set(
      tickets
        .filter((ticket) => ticket.outageGroup?.groupId)
        .map((ticket) => ticket.outageGroup.groupId),
    ).size
    const firstCallResolved = tickets.filter((ticket) => ticket.firstCallResolution).length
    const feedbackRatings = tickets
      .map((ticket) => ticket.customerFeedback?.rating)
      .filter((rating) => typeof rating === 'number')
    const averageCsat = feedbackRatings.length
      ? Number((feedbackRatings.reduce((sum, rating) => sum + rating, 0) / feedbackRatings.length).toFixed(1))
      : 0

    response.json({
      total,
      open,
      resolved,
      breached,
      activeBreaches: breached,
      groupedOutages,
      firstCallResolutionRate: total ? Math.round((firstCallResolved / total) * 100) : 0,
      averageCsat,
      successRate: resolved ? Math.round((resolvedOnTime / resolved) * 100) : 100,
    })
  } catch (error) {
    next(error)
  }
})

app.get('/api/sla-rules', async (_request, response) => {
  response.json(slaMatrix)
})

app.post('/api/tickets/reference/:reference/feedback', async (request, response, next) => {
  try {
    const referenceId = fromReference(request.params.reference)

    if (!referenceId) {
      response.status(404).json({ error: 'Ticket not found' })
      return
    }

    updateRuntimeStore((store) => {
      const meta = store.ticketMeta[referenceId] ?? {}
      meta.customerFeedback = {
        rating: Number(request.body.rating),
        comment: request.body.comment ?? '',
        submittedAt: new Date().toISOString(),
      }
      appendCommunication(
        meta,
        makeCommunicationEntry({
          channel: 'Customer Portal',
          template: 'customer_feedback',
          message: `Customer submitted satisfaction rating ${request.body.rating}/5 for ${request.params.reference}.`,
        }),
      )
      store.ticketMeta[referenceId] = meta
      return store
    })

    const tickets = await getTicketsMapped()
    response.status(201).json(tickets.find((ticket) => ticket.odooId === referenceId) ?? null)
  } catch (error) {
    next(error)
  }
})

if (fs.existsSync(indexHtmlPath)) {
  app.use(express.static(distDir))
  app.get(/^(?!\/api|\/uploads).*/, (_request, response) => {
    response.sendFile(indexHtmlPath)
  })
}

app.use((error, _request, response, _next) => {
  response.status(500).json({
    error: error.message || 'Unexpected server error',
  })
})

app.listen(port, () => {
  console.log(`ESAL Utility CRM listening on port ${port}`)
})

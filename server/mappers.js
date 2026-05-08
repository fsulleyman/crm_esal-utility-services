import {
  buildAssignmentMessage,
  buildResolutionMessage,
  buildTicketLoggedMessage,
  getCategoryFamily,
  getServiceZone,
  getSlaPolicy,
  utilityCustomerProfiles,
} from './utilityConfig.js'
import {
  customers as seedCustomers,
  inventoryItems as seedInventoryItems,
  technicians as seedTechnicians,
  tickets as seedTickets,
} from '../src/data/mockData.js'

const teamDefaults = {
  'ESAL Metering Team': 'Kwame Asante',
  'ESAL Billing Support': 'Linda Sarkodie',
  'ESAL Customer Service': 'Linda Sarkodie',
  'ESAL Field Operations': 'Michael Tetteh',
}

function normalize(value) {
  return String(value ?? '').trim().toLowerCase()
}

function digitsOnly(value) {
  return String(value ?? '').replace(/\D/g, '')
}

function stripHtml(value) {
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

function plusHours(dateString, hours) {
  return new Date(new Date(dateString).getTime() + hours * 60 * 60 * 1000).toISOString()
}

function buildSeedCustomerIndex() {
  const map = new Map()

  for (const customer of seedCustomers) {
    map.set(normalize(customer.name), customer)
    map.set(digitsOnly(customer.phoneNumber), customer)
    map.set(normalize(customer.meterNumber), customer)
  }

  return map
}

const seedCustomerIndex = buildSeedCustomerIndex()
const seedTicketIndex = new Map(
  seedTickets.map((ticket) => [`${normalize(ticket.customerName)}::${normalize(ticket.category)}`, ticket]),
)
const seedInventoryIndex = new Map(seedInventoryItems.map((item) => [normalize(item.name), item]))
const seedTechnicianIndex = new Map(seedTechnicians.map((tech) => [normalize(tech.name), tech]))

export function toReference(ticketId) {
  return `ESAL-TK-${String(ticketId).padStart(4, '0')}`
}

export function fromReference(reference) {
  const match = String(reference ?? '').match(/(\d+)$/)
  return match ? Number(match[1]) : null
}

function findSeedCustomer(partner) {
  return (
    seedCustomerIndex.get(normalize(partner.name)) ??
    seedCustomerIndex.get(digitsOnly(partner.phone)) ??
    null
  )
}

export function mapCustomer(partner) {
  const seed = findSeedCustomer(partner)
  const profile = utilityCustomerProfiles[partner.id] ?? {}
  const district = profile.district || partner.city || seed?.district || 'Not configured in Odoo'
  const region = profile.region || (district === 'Kasoa' ? 'Central Region' : 'Greater Accra')
  const address = [partner.street, district].filter(Boolean).join(', ') || seed?.address || district

  return {
    id: `CUS-${String(partner.id).padStart(3, '0')}`,
    odooId: partner.id,
    name: partner.name,
    meterNumber: profile.meterNumber ?? seed?.meterNumber ?? null,
    accountNumber: profile.accountNumber ?? null,
    phoneNumber: partner.phone || seed?.phoneNumber || '',
    altPhone: profile.altPhone ?? null,
    district,
    region,
    accountType: seed?.accountType ?? 'Customer account',
    tariffClass: profile.tariffClass ?? seed?.tariffClass ?? 'Not configured in Odoo',
    address,
    transformerId: profile.transformerId ?? seed?.transformer ?? 'Not configured in Odoo',
    feeder: profile.feeder ?? seed?.feeder ?? 'Not configured in Odoo',
    email: partner.email || seed?.email || '',
    gpsCoords: profile.gpsCoords ?? null,
    connectionType: profile.connectionType ?? seed?.accountType ?? 'Unknown',
    status: profile.status ?? 'Active',
    serviceZone: getServiceZone(district),
  }
}

export function isLikelyCustomer(partner) {
  const seed = findSeedCustomer(partner)
  const profile = utilityCustomerProfiles[partner.id]
  return Boolean(seed || profile || partner.city || partner.street)
}

function ticketPriority(priority) {
  if (priority === '2' || priority === '3') {
    return 'High'
  }

  if (priority === '1') {
    return 'Medium'
  }

  return 'Low'
}

function stageStatus(stageName) {
  return {
    New: 'Open',
    'In Progress': 'In Progress',
    'On Hold': 'Escalated',
    Solved: 'Resolved',
    Cancelled: 'Cancelled',
  }[stageName] ?? stageName
}

function inferTechnicianName(ticket, employees) {
  if (ticket.user_id?.[1]) {
    return ticket.user_id[1]
  }

  const seed = seedTicketIndex.get(`${normalize(ticket.partner_name)}::${normalize(ticket.name)}`)
  if (seed?.technicianName) {
    return seed.technicianName
  }

  const teamName = ticket.team_id?.[1]
  const preferred = teamDefaults[teamName]
  if (!preferred) {
    return 'Dispatch Pending'
  }

  const employee = employees.find((entry) => normalize(entry.name) === normalize(preferred))
  return employee?.name ?? preferred
}

function defaultCommunicationLog(mappedTicket) {
  const log = [
    {
      id: `${mappedTicket.reference}-logged`,
      at: mappedTicket.createdAt,
      channel: mappedTicket.channel,
      direction: 'outbound',
      template: 'ticket_logged',
      message: buildTicketLoggedMessage(mappedTicket),
    },
  ]

  if (mappedTicket.assignedTeam) {
    log.push({
      id: `${mappedTicket.reference}-assigned`,
      at: mappedTicket.createdAt,
      channel: 'SMS',
      direction: 'outbound',
      template: 'assignment_notice',
      message: buildAssignmentMessage(mappedTicket),
    })
  }

  if (mappedTicket.status === 'Resolved') {
    log.push({
      id: `${mappedTicket.reference}-resolved`,
      at: mappedTicket.resolvedAt ?? mappedTicket.createdAt,
      channel: 'SMS',
      direction: 'outbound',
      template: 'resolution_notice',
      message: buildResolutionMessage(mappedTicket),
    })
  }

  return log
}

export function mapTicket(ticket, customersById, employees = [], runtimeMeta = {}) {
  const customer = customersById.get(ticket.partner_id?.[0]) ?? null
  const seed = seedTicketIndex.get(`${normalize(ticket.partner_name)}::${normalize(ticket.name)}`)
  const category = seed?.category ?? ticket.name
  const priority = ticketPriority(ticket.priority)
  const status = stageStatus(ticket.stage_id?.[1] ?? 'New')
  const createdAt = new Date(ticket.create_date).toISOString()
  const slaPolicy = getSlaPolicy(category, customer?.district ?? 'Unknown')
  const dueAt = ticket.sla_deadline
    ? new Date(ticket.sla_deadline).toISOString()
    : plusHours(createdAt, slaPolicy.hoursToResolve)
  const technicianName = inferTechnicianName(ticket, employees)

  const mapped = {
    id: `TIC-${String(ticket.id).padStart(3, '0')}`,
    odooId: ticket.id,
    reference: toReference(ticket.id),
    category,
    categoryFamily: getCategoryFamily(category),
    subCategory: runtimeMeta.subCategory ?? seed?.subCategory ?? ticket.name,
    customerName: ticket.partner_name,
    meterNumber: customer?.meterNumber ?? null,
    accountNumber: customer?.accountNumber ?? null,
    phoneNumber: ticket.partner_phone || customer?.phoneNumber || '',
    altPhone: customer?.altPhone ?? null,
    district: customer?.district ?? 'Not configured in Odoo',
    region: customer?.region ?? 'Not configured in Odoo',
    transformerId: customer?.transformerId ?? 'Not configured in Odoo',
    feeder: customer?.feeder ?? 'Not configured in Odoo',
    gpsCoords: customer?.gpsCoords ?? null,
    tariffClass: customer?.tariffClass ?? 'Not configured in Odoo',
    connectionType: customer?.connectionType ?? 'Unknown',
    customerStatus: customer?.status ?? 'Active',
    priority,
    status,
    assignedTeam: ticket.team_id?.[1] ?? 'Unassigned Team',
    technicianName,
    technicianStatus:
      status === 'Resolved'
        ? 'Completed'
        : technicianName === 'Dispatch Pending'
          ? 'Awaiting assignment'
          : `${ticket.stage_id?.[1] ?? 'New'} by operations team`,
    createdAt,
    dueAt,
    resolvedAt: status === 'Resolved' ? new Date(ticket.write_date ?? ticket.create_date).toISOString() : null,
    slaHours: slaPolicy.hoursToResolve,
    slaPolicy,
    serviceZone: customer?.serviceZone ?? getServiceZone(customer?.district ?? 'Unknown'),
    resolutionNotes: stripHtml(ticket.description) || 'No additional notes yet.',
    preferredContactMethod: runtimeMeta.preferredContactMethod ?? 'Phone Call',
    channel: runtimeMeta.channel ?? 'Customer Portal',
    loggedBy: runtimeMeta.loggedBy ?? 'Portal Self-Service',
    photoName: runtimeMeta.photoName ?? null,
    outageGroup: runtimeMeta.groupId
      ? {
          groupId: runtimeMeta.groupId,
          linkedCustomersCount: runtimeMeta.linkedCustomers?.length ?? 1,
          categoryFamily: runtimeMeta.categoryFamily ?? getCategoryFamily(category),
        }
      : null,
    linkedCustomersCount: runtimeMeta.linkedCustomers?.length ?? 1,
    teamVehicle: runtimeMeta.teamVehicle ?? null,
    materialsUsed: runtimeMeta.materialsUsed ?? [],
    customerEvidence: runtimeMeta.customerEvidence ?? [],
    evidence: runtimeMeta.evidence ?? [],
    beforeEvidence: runtimeMeta.beforeEvidence ?? [],
    afterEvidence: runtimeMeta.afterEvidence ?? [],
    resolutionComment: runtimeMeta.resolutionComment ?? null,
    firstCallResolution: runtimeMeta.firstCallResolution ?? false,
    customerFeedback: runtimeMeta.customerFeedback ?? null,
  }

  mapped.communicationLog = [
    ...defaultCommunicationLog(mapped),
    ...(runtimeMeta.communications ?? []),
  ]

  return mapped
}

export function mapInventoryItem(product) {
  const seed = seedInventoryIndex.get(normalize(product.name))

  return {
    id: `INV-${String(product.id).padStart(3, '0')}`,
    odooId: product.id,
    name: product.name,
    category: product.categ_id?.[1] ?? 'Inventory',
    quantity: Number(product.qty_available ?? 0),
    unit: seed?.unit ?? 'units',
    reorderLevel: seed?.reorderLevel ?? 10,
    district: 'Main Warehouse',
    usageThisWeek: seed?.usageThisWeek ?? 0,
    defaultCode: product.default_code || '',
  }
}

export function mapTechnician(employee) {
  const seed = seedTechnicianIndex.get(normalize(employee.name))

  return {
    id: `TECH-${String(employee.id).padStart(3, '0')}`,
    odooId: employee.id,
    name: employee.name,
    role: employee.job_title || seed?.role || 'Operations Staff',
    team: seed?.team ?? 'ESAL Operations',
    district: seed?.district ?? 'Not configured in Odoo',
    workload: seed?.workload ?? 0,
    score: seed?.score ?? 85,
    email: employee.work_email || '',
  }
}

function inferMaterials(category) {
  const materials = {
    'Prepaid Token Failed': ['Meter reset token', 'Terminal seal'],
    'Low Voltage': ['Voltage logger', 'Service clamp'],
    'Low Voltage Complaint': ['Voltage logger', 'Service clamp'],
    Outage: ['11kV fuse links', 'Safety helmet'],
    'Area Outage': ['11kV fuse links', 'Safety helmet'],
    'Billing Complaint': ['Customer ledger printout'],
    'Billing Dispute': ['Customer ledger printout'],
    Reconnection: ['Service reconnect kit'],
    'Reconnection Request': ['Service reconnect kit'],
  }

  return materials[category] ?? ['Field inspection kit']
}

export function mapTechnicianJob(ticket, techniciansByName) {
  const mappedStatus =
    ticket.status === 'Open'
      ? 'Assigned'
      : ticket.status === 'Escalated'
        ? 'Escalated'
        : ticket.status

  const technician = techniciansByName.get(normalize(ticket.technicianName))

  return {
    jobId: `JOB-${String(ticket.odooId).padStart(4, '0')}`,
    ticketId: ticket.odooId,
    ticketReference: ticket.reference,
    customerName: ticket.customerName,
    meterNumber: ticket.meterNumber,
    accountNumber: ticket.accountNumber,
    customerLocation: ticket.district,
    issueType: ticket.category,
    transformerId: ticket.transformerId,
    serviceZone: ticket.serviceZone,
    technicianName: technician?.name ?? ticket.technicianName,
    status: mappedStatus,
    materialsRequired: inferMaterials(ticket.category),
    beforePhotoRequired: true,
    afterPhotoRequired: mappedStatus !== 'Completed',
    dueAt: ticket.dueAt,
    teamVehicle: ticket.teamVehicle ?? 'Dispatch vehicle not assigned',
    materialsUsed: ticket.materialsUsed ?? [],
    customerEvidence: ticket.customerEvidence ?? [],
    beforeEvidence: ticket.beforeEvidence ?? [],
    afterEvidence: ticket.afterEvidence ?? [],
    resolutionComment: ticket.resolutionComment ?? null,
    firstCallResolution: ticket.firstCallResolution ?? false,
  }
}

export function statusToStageName(status) {
  return {
    Open: 'New',
    Assigned: 'New',
    'In Progress': 'In Progress',
    Escalated: 'On Hold',
    Resolved: 'Solved',
    Completed: 'Solved',
    Cancelled: 'Cancelled',
  }[status] ?? 'New'
}

export function buildTechniciansByName(technicians) {
  return new Map(technicians.map((technician) => [normalize(technician.name), technician]))
}

export function findCustomerMatch(customers, identifier) {
  const normalized = normalize(identifier)
  const digits = digitsOnly(identifier)

  return (
    customers.find((customer) => normalize(customer.meterNumber) === normalized) ??
    customers.find((customer) => digitsOnly(customer.phoneNumber) === digits) ??
    customers.find((customer) => digitsOnly(customer.altPhone) === digits) ??
    customers.find((customer) => normalize(customer.accountNumber) === normalized) ??
    customers.find((customer) => normalize(customer.name) === normalized) ??
    customers.find((customer) => normalize(customer.email) === normalized) ??
    null
  )
}

export const utilityCustomerProfiles = {
  8: {
    meterNumber: 'ESAL-000123',
    accountNumber: 'ACC-000123',
    altPhone: '+233 24 410 0123',
    gpsCoords: '5.6698,-0.1643',
    region: 'Greater Accra',
    district: 'Madina',
    transformerId: 'MAD-TX-14',
    tariffClass: 'Residential',
    connectionType: 'Prepaid',
    status: 'Active',
    feeder: 'Madina North Feeder',
  },
  9: {
    meterNumber: 'ESAL-000124',
    accountNumber: 'ACC-000124',
    altPhone: '+233 20 511 0124',
    gpsCoords: '5.5349,-0.4168',
    region: 'Central Region',
    district: 'Kasoa',
    transformerId: 'KAS-TX-08',
    tariffClass: 'Residential',
    connectionType: 'Postpaid',
    status: 'Active',
    feeder: 'Kasoa Central Feeder',
  },
  10: {
    meterNumber: 'ESAL-000125',
    accountNumber: 'ACC-000125',
    altPhone: '+233 55 311 0125',
    gpsCoords: '5.6691,-0.0166',
    region: 'Greater Accra',
    district: 'Tema',
    transformerId: 'TEM-TX-04',
    tariffClass: 'SME Commercial',
    connectionType: 'Commercial',
    status: 'Active',
    feeder: 'Tema Industrial Feeder',
  },
  11: {
    meterNumber: 'ESAL-000126',
    accountNumber: 'ACC-000126',
    altPhone: '+233 26 611 0126',
    gpsCoords: '5.7052,-0.1705',
    region: 'Greater Accra',
    district: 'Adenta',
    transformerId: 'ADE-TX-11',
    tariffClass: 'Residential',
    connectionType: 'Prepaid',
    status: 'Active',
    feeder: 'Adenta South Feeder',
  },
  12: {
    meterNumber: 'ESAL-000127',
    accountNumber: 'ACC-000127',
    altPhone: '+233 24 711 0127',
    gpsCoords: '5.6402,-0.1536',
    region: 'Greater Accra',
    district: 'East Legon',
    transformerId: 'ELG-TX-05',
    tariffClass: 'High Consumption Commercial',
    connectionType: 'Commercial',
    status: 'Active',
    feeder: 'Legon Business Feeder',
  },
}

const metroDistricts = new Set(['Madina', 'Adenta', 'East Legon', 'Tema'])
const periUrbanDistricts = new Set(['Kasoa'])

export function getServiceZone(district) {
  if (metroDistricts.has(district)) {
    return 'Accra Metro'
  }

  if (periUrbanDistricts.has(district)) {
    return 'Peri-Urban'
  }

  return 'Rural'
}

export const outageLikeCategories = new Set(['Outage', 'Area Outage', 'Low Voltage', 'Transformer Fault'])

export function getCategoryFamily(category) {
  if (outageLikeCategories.has(category)) {
    return 'Outage Management'
  }

  if (['Prepaid Token Failed', 'Faulty Meter'].includes(category)) {
    return 'Metering'
  }

  if (['Billing Complaint', 'Billing Dispute'].includes(category)) {
    return 'Billing'
  }

  if (['New Connection', 'Reconnection', 'Reconnection Request'].includes(category)) {
    return 'Commercial Services'
  }

  if (['Illegal Connection'].includes(category)) {
    return 'Technical Safety'
  }

  return 'Customer Service'
}

export const slaMatrix = [
  {
    id: 'sla-outage-metro',
    category: 'Outage',
    appliesTo: ['Outage', 'Area Outage'],
    serviceZone: 'Accra Metro',
    hoursToResolve: 6,
    escalationTarget: 'Regional Control Room',
  },
  {
    id: 'sla-outage-rural',
    category: 'Outage',
    appliesTo: ['Outage', 'Area Outage'],
    serviceZone: 'Rural',
    hoursToResolve: 24,
    escalationTarget: 'Regional Operations Manager',
  },
  {
    id: 'sla-low-voltage',
    category: 'Low Voltage',
    appliesTo: ['Low Voltage', 'Low Voltage Complaint'],
    serviceZone: 'All Zones',
    hoursToResolve: 12,
    escalationTarget: 'Field Operations Supervisor',
  },
  {
    id: 'sla-transformer',
    category: 'Transformer Fault',
    appliesTo: ['Transformer Fault'],
    serviceZone: 'All Zones',
    hoursToResolve: 4,
    escalationTarget: 'Distribution Maintenance Lead',
  },
  {
    id: 'sla-prepaid',
    category: 'Prepaid Token Failed',
    appliesTo: ['Prepaid Token Failed'],
    serviceZone: 'All Zones',
    hoursToResolve: 4,
    escalationTarget: 'Metering Team Lead',
  },
  {
    id: 'sla-meter',
    category: 'Faulty Meter',
    appliesTo: ['Faulty Meter'],
    serviceZone: 'All Zones',
    hoursToResolve: 48,
    escalationTarget: 'Metering Team Lead',
  },
  {
    id: 'sla-billing',
    category: 'Billing',
    appliesTo: ['Billing Complaint', 'Billing Dispute'],
    serviceZone: 'All Zones',
    hoursToResolve: 72,
    escalationTarget: 'Billing Support Supervisor',
  },
  {
    id: 'sla-reconnection',
    category: 'Reconnection',
    appliesTo: ['Reconnection', 'Reconnection Request'],
    serviceZone: 'All Zones',
    hoursToResolve: 12,
    escalationTarget: 'Commercial Services Lead',
  },
  {
    id: 'sla-illegal',
    category: 'Illegal Connection',
    appliesTo: ['Illegal Connection'],
    serviceZone: 'All Zones',
    hoursToResolve: 8,
    escalationTarget: 'Safety Compliance Lead',
  },
  {
    id: 'sla-new-connection',
    category: 'New Connection',
    appliesTo: ['New Connection'],
    serviceZone: 'All Zones',
    hoursToResolve: 120,
    escalationTarget: 'New Connections Coordinator',
  },
]

export function getSlaPolicy(category, district) {
  const zone = getServiceZone(district)

  const exact =
    slaMatrix.find(
      (rule) =>
        rule.appliesTo.includes(category) && (rule.serviceZone === zone || rule.serviceZone === 'All Zones'),
    ) ??
    slaMatrix.find((rule) => rule.appliesTo.includes(category))

  return (
    exact ?? {
      id: 'sla-default',
      category,
      appliesTo: [category],
      serviceZone: zone,
      hoursToResolve: 24,
      escalationTarget: 'Service Operations Lead',
    }
  )
}

export function buildTicketLoggedMessage(ticket) {
  return `Ticket ${ticket.reference} logged. ${ticket.category} reported. SLA target: ${ticket.slaPolicy.hoursToResolve}hrs.`
}

export function buildAssignmentMessage(ticket) {
  return `${ticket.assignedTeam} has received ticket ${ticket.reference}. Technician status: ${ticket.technicianStatus}.`
}

export function buildResolutionMessage(ticket) {
  return `Ticket ${ticket.reference} has been marked resolved. Thank you for reporting to ESAL Utility Services.`
}

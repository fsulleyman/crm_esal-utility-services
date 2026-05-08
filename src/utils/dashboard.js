import { getHoursRemaining } from './formatters'

export function getTicketSummary(tickets) {
  const total = tickets.length
  const open = tickets.filter((ticket) => ticket.status !== 'Resolved').length
  const resolved = tickets.filter((ticket) => ticket.status === 'Resolved').length
  const breached = tickets.filter(
    (ticket) => ticket.status !== 'Resolved' && getHoursRemaining(ticket.dueAt) < 0,
  ).length

  return { total, open, resolved, breached }
}

export function groupTicketsByCategory(tickets) {
  return Object.entries(
    tickets.reduce((accumulator, ticket) => {
      accumulator[ticket.category] = (accumulator[ticket.category] ?? 0) + 1
      return accumulator
    }, {}),
  ).map(([name, value]) => ({ name, value }))
}

export function groupTicketsByDistrict(tickets) {
  return Object.entries(
    tickets.reduce((accumulator, ticket) => {
      accumulator[ticket.district] = (accumulator[ticket.district] ?? 0) + 1
      return accumulator
    }, {}),
  )
    .map(([district, ticketsCount]) => ({ district, tickets: ticketsCount }))
    .sort((left, right) => right.tickets - left.tickets)
}

export function getTechnicianWorkload(jobs) {
  return Object.entries(
    jobs.reduce((accumulator, job) => {
      accumulator[job.technicianName] = (accumulator[job.technicianName] ?? 0) + 1
      return accumulator
    }, {}),
  ).map(([technician, jobsCount]) => ({
    technician,
    jobs: jobsCount,
  }))
}

export function getOutageTrend(tickets) {
  const relevant = tickets.filter((ticket) =>
    ['Outage', 'Transformer Fault', 'Low Voltage'].includes(ticket.category),
  )

  return Object.entries(
    relevant.reduce((accumulator, ticket) => {
      const key = new Date(ticket.createdAt).toLocaleDateString('en-CA')
      accumulator[key] = (accumulator[key] ?? 0) + 1
      return accumulator
    }, {}),
  ).map(([date, outages]) => ({ date, outages }))
}

export function getInventoryAlerts(items) {
  return items.filter((item) => item.quantity <= item.reorderLevel)
}

export function getSlaSuccessRate(tickets) {
  const resolved = tickets.filter((ticket) => ticket.status === 'Resolved')

  if (!resolved.length) {
    return 100
  }

  const onTime = resolved.filter((ticket) => new Date(ticket.resolvedAt) <= new Date(ticket.dueAt))
  return Math.round((onTime.length / resolved.length) * 100)
}

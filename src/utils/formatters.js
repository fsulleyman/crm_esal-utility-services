export function cn(...classes) {
  return classes.filter(Boolean).join(' ')
}

export function formatDateTime(value) {
  return new Intl.DateTimeFormat('en-GH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function formatDate(value) {
  return new Intl.DateTimeFormat('en-GH', {
    dateStyle: 'medium',
  }).format(new Date(value))
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-GH').format(value)
}

export function getHoursRemaining(dueAt) {
  const diff = new Date(dueAt).getTime() - Date.now()
  return Math.round(diff / (1000 * 60 * 60))
}

export function formatCountdown(dueAt) {
  const hours = getHoursRemaining(dueAt)

  if (hours < 0) {
    return `${Math.abs(hours)}h overdue`
  }

  if (hours < 24) {
    return `${hours}h left`
  }

  const days = Math.ceil(hours / 24)
  return `${days}d left`
}

export function getPriorityTone(priority) {
  return {
    High: 'bg-red-50 text-red-700 border-red-200',
    Medium: 'bg-amber-50 text-amber-700 border-amber-200',
    Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  }[priority] ?? 'bg-slate-100 text-slate-700 border-slate-200'
}

export function getStatusTone(status) {
  return {
    Open: 'bg-slate-100 text-slate-700 border-slate-200',
    Assigned: 'bg-blue-50 text-blue-700 border-blue-200',
    'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
    Escalated: 'bg-red-50 text-red-700 border-red-200',
    Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  }[status] ?? 'bg-slate-100 text-slate-700 border-slate-200'
}

export function getSlaTone(dueAt, status) {
  if (status === 'Resolved' || status === 'Completed') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }

  const hours = getHoursRemaining(dueAt)

  if (hours < 0) {
    return 'bg-red-50 text-red-700 border-red-200'
  }

  if (hours <= 4) {
    return 'bg-amber-50 text-amber-700 border-amber-200'
  }

  return 'bg-teal-50 text-teal-700 border-teal-200'
}

import { Link2, MapPinned, RadioTower, TimerReset, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Panel from '../components/ui/Panel'
import SectionHeader from '../components/ui/SectionHeader'
import CountdownPill from '../components/ui/CountdownPill'
import { getOutageGroups, updateTicketStatus } from '../services/odooApi'

export default function OutageOperationsPage() {
  const [groups, setGroups] = useState([])
  const [message, setMessage] = useState('')
  const [activeGroupId, setActiveGroupId] = useState('')

  async function loadGroups() {
    setGroups(await getOutageGroups())
  }

  useEffect(() => {
    loadGroups()
  }, [])

  async function handleGroupStatus(group, status) {
    if (!group.parentTicketReference) {
      return
    }

    setActiveGroupId(group.groupId)
    setMessage('')
    await updateTicketStatus(group.parentTicketReference, { status })
    await loadGroups()
    setMessage(`${group.parentTicketReference} moved to ${status}.`)
    setActiveGroupId('')
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Bulk incidents"
        title="Transformer-level outage operations"
        description="This workspace groups outage-related complaints by transformer so operations teams can respond to one incident affecting many customers instead of treating every call as a separate fault."
      />

      {message ? (
        <div className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800">
          {message}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Panel className="p-5">
          <p className="text-sm text-slate-500">Active outage groups</p>
          <p className="mt-4 text-3xl font-semibold text-slate-900">{groups.length}</p>
        </Panel>
        <Panel className="p-5">
          <p className="text-sm text-slate-500">Linked customers</p>
          <p className="mt-4 text-3xl font-semibold text-slate-900">
            {groups.reduce((sum, group) => sum + group.linkedCustomersCount, 0)}
          </p>
        </Panel>
        <Panel className="p-5">
          <p className="text-sm text-slate-500">Distinct transformers</p>
          <p className="mt-4 text-3xl font-semibold text-slate-900">
            {new Set(groups.map((group) => group.transformerId)).size}
          </p>
        </Panel>
        <Panel className="p-5">
          <p className="text-sm text-slate-500">Escalation-ready groups</p>
          <p className="mt-4 text-3xl font-semibold text-slate-900">
            {groups.filter((group) => group.parentTicketStatus !== 'Resolved').length}
          </p>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {groups.map((group) => (
          <Panel key={group.groupId} className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-950 px-3 py-1 text-xs font-semibold text-white">
                {group.groupId}
              </span>
              {group.slaDeadline ? (
                <CountdownPill dueAt={group.slaDeadline} status={group.parentTicketStatus ?? 'Open'} />
              ) : null}
            </div>

            <h3 className="mt-5 text-2xl font-semibold">{group.parentTicketCategory ?? 'Grouped outage'}</h3>
            <p className="mt-2 text-sm text-slate-500">
              Parent ticket {group.parentTicketReference ?? 'Unavailable'} • {group.assignedTeam ?? 'Assignment pending'}
            </p>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <MapPinned className="size-4 text-teal-700" />
                  Transformer
                </div>
                <p className="mt-2 font-semibold text-slate-900">{group.transformerId}</p>
                <p className="mt-1 text-sm text-slate-600">{group.district} • {group.serviceZone}</p>
              </div>
              <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <Users className="size-4 text-teal-700" />
                  Linked customers
                </div>
                <p className="mt-2 font-semibold text-slate-900">{group.linkedCustomersCount}</p>
                <p className="mt-1 text-sm text-slate-600">{group.categoryFamily}</p>
              </div>
            </div>

            <div className="mt-6 rounded-[22px] border border-slate-200 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <RadioTower className="size-4 text-teal-700" />
                Affected customers
              </div>
              <div className="mt-4 space-y-3">
                {group.linkedCustomers.map((customer) => (
                  <div key={`${group.groupId}-${customer.meterNumber ?? customer.phoneNumber}`} className="rounded-2xl bg-slate-50 px-4 py-4">
                    <p className="font-semibold text-slate-900">{customer.name}</p>
                    <p className="mt-1 text-sm text-slate-600">
                      {customer.meterNumber ?? 'Meter pending'} • {customer.accountNumber ?? 'Account pending'}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {customer.phoneNumber} • {customer.district}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {group.parentTicketReference ? (
                <Link to={`/track?reference=${group.parentTicketReference}`} className="btn-primary">
                  <Link2 className="size-4" />
                  Open parent ticket
                </Link>
              ) : null}
              <button
                type="button"
                className="btn-secondary"
                disabled={activeGroupId === group.groupId || !group.parentTicketReference}
                onClick={() => handleGroupStatus(group, 'In Progress')}
              >
                Dispatch to site
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={activeGroupId === group.groupId || !group.parentTicketReference}
                onClick={() => handleGroupStatus(group, 'Escalated')}
              >
                Escalate outage
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={activeGroupId === group.groupId || !group.parentTicketReference}
                onClick={() => handleGroupStatus(group, 'Resolved')}
              >
                Mark resolved
              </button>
              <div className="btn-secondary">
                <TimerReset className="size-4" />
                SLA zone: {group.serviceZone ?? 'Pending'}
              </div>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  )
}

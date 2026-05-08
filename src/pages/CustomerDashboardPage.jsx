import { Bolt, Clock3, FileText, MapPinned, PhoneCall, PlusCircle, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import DataTable from '../components/ui/DataTable'
import Panel from '../components/ui/Panel'
import SectionHeader from '../components/ui/SectionHeader'
import CountdownPill from '../components/ui/CountdownPill'
import PriorityBadge from '../components/ui/PriorityBadge'
import StatusBadge from '../components/ui/StatusBadge'
import { authenticateCustomer, getTickets } from '../services/odooApi'
import { formatDateTime } from '../utils/formatters'

export default function CustomerDashboardPage() {
  const [searchParams] = useSearchParams()
  const [customer, setCustomer] = useState(null)
  const [tickets, setTickets] = useState([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const lookup = searchParams.get('lookup') ?? searchParams.get('meter') ?? 'ESAL-000123'

    async function load() {
      const [customerRecord, allTickets] = await Promise.all([
        authenticateCustomer(lookup),
        getTickets(),
      ])

      setCustomer(customerRecord)
      if (customerRecord) {
        setTickets(
          allTickets.filter(
            (ticket) =>
              ticket.meterNumber === customerRecord.meterNumber ||
              ticket.phoneNumber === customerRecord.phoneNumber ||
              ticket.customerName === customerRecord.name,
          ),
        )
      } else {
        setTickets([])
      }
      setLoaded(true)
    }

    load()
  }, [searchParams])

  if (!customer && !loaded) {
    return (
      <div className="section-shell py-10">
        <Panel className="p-8">
          <p className="text-sm text-slate-500">Loading customer account...</p>
        </Panel>
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="section-shell py-10">
        <Panel className="p-8">
          <p className="text-sm text-slate-500">
            No customer account matched that lookup. Try returning to the login page and selecting a live Odoo customer.
          </p>
        </Panel>
      </div>
    )
  }

  const activeTickets = tickets.filter((ticket) => ticket.status !== 'Resolved').length

  return (
    <div className="section-shell py-10">
      <SectionHeader
        eyebrow="Customer dashboard"
        title={`${customer.name}'s electricity service account`}
        description="Customers can review meter details, current complaint status, and past support interactions without calling the office for every update."
        action={
          <div className="flex flex-wrap gap-3">
            <Link to={`/report?meter=${customer.meterNumber ?? ''}`} className="btn-primary">
              <PlusCircle className="size-4" />
              Report complaint
            </Link>
            <Link to="/track" className="btn-secondary">
              Track complaint
            </Link>
          </div>
        }
      />

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Panel className="p-7">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Meter number', value: customer.meterNumber ?? 'Not yet configured in Odoo', icon: Bolt },
              { label: 'Account number', value: customer.accountNumber ?? 'Pending', icon: Zap },
              { label: 'District', value: customer.district, icon: MapPinned },
              { label: 'Active tickets', value: activeTickets, icon: FileText },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="rounded-[24px] border border-slate-200 bg-slate-50 p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-500">{label}</p>
                  <Icon className="size-4 text-teal-700" />
                </div>
                <p className="mt-4 text-xl font-semibold text-slate-900">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="rounded-[24px] border border-slate-200 p-5">
              <p className="text-sm text-slate-500">Service address</p>
              <p className="mt-2 text-lg font-semibold">{customer.address}</p>
              <p className="mt-4 text-sm text-slate-500">Feeder</p>
              <p className="mt-1 font-medium text-slate-800">{customer.feeder}</p>
              <p className="mt-4 text-sm text-slate-500">Transformer</p>
              <p className="mt-1 font-medium text-slate-800">{customer.transformerId}</p>
            </div>
            <div className="rounded-[24px] border border-slate-200 p-5">
              <p className="text-sm text-slate-500">Contact details</p>
              <p className="mt-2 text-lg font-semibold">{customer.phoneNumber}</p>
              <p className="mt-1 text-slate-600">{customer.email}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Connection</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{customer.connectionType}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Status</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{customer.status}</p>
                </div>
              </div>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
                <PhoneCall className="size-3.5" />
                Preferred escalation via phone
              </div>
            </div>
          </div>
        </Panel>

        <Panel className="p-7">
          <p className="eyebrow">Current service updates</p>
          <div className="mt-6 space-y-4">
            {tickets.slice(0, 3).map((ticket) => (
              <div key={ticket.reference} className="rounded-[24px] border border-slate-200 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                  <CountdownPill dueAt={ticket.dueAt} status={ticket.status} />
                </div>
                <h3 className="mt-4 text-lg font-semibold">{ticket.category}</h3>
                <p className="mt-1 text-sm text-slate-500">{ticket.reference}</p>
                <p className="mt-3 text-sm leading-7 text-slate-600">{ticket.resolutionNotes}</p>
                <div className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-700">
                  <Clock3 className="size-4 text-teal-700" />
                  Logged {formatDateTime(ticket.createdAt)}
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-8">
        <DataTable
          title="Complaint history"
          description="Full ticket record for this electricity account."
          rows={tickets}
          columns={[
            { key: 'reference', header: 'Reference' },
            { key: 'category', header: 'Issue' },
            {
              key: 'status',
              header: 'Status',
              render: (row) => <StatusBadge status={row.status} />,
            },
            {
              key: 'priority',
              header: 'Priority',
              render: (row) => <PriorityBadge priority={row.priority} />,
            },
            {
              key: 'createdAt',
              header: 'Date created',
              render: (row) => formatDateTime(row.createdAt),
            },
            {
              key: 'sla',
              header: 'SLA',
              render: (row) => <CountdownPill dueAt={row.dueAt} status={row.status} />,
            },
          ]}
        />
      </div>
    </div>
  )
}

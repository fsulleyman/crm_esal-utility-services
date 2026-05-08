import {
  Activity,
  AlertTriangle,
  Boxes,
  CheckCircle2,
  FileWarning,
  Filter,
  MapPinned,
  RadioTower,
} from 'lucide-react'
import { useDeferredValue, useEffect, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import ChartCard from '../components/charts/ChartCard'
import DataTable from '../components/ui/DataTable'
import Panel from '../components/ui/Panel'
import PriorityBadge from '../components/ui/PriorityBadge'
import SectionHeader from '../components/ui/SectionHeader'
import StatCard from '../components/ui/StatCard'
import StatusBadge from '../components/ui/StatusBadge'
import CountdownPill from '../components/ui/CountdownPill'
import { getInventoryItems, getSLAMetrics, getTechnicianJobs, getTickets } from '../services/odooApi'
import {
  getInventoryAlerts,
  getOutageTrend,
  getTechnicianWorkload,
  getTicketSummary,
  groupTicketsByCategory,
  groupTicketsByDistrict,
} from '../utils/dashboard'
import { formatDateTime } from '../utils/formatters'

const pieColors = ['#18b4a0', '#0b2236', '#f59e0b', '#dc2626', '#38bdf8']

export default function AdminDashboardPage() {
  const [tickets, setTickets] = useState([])
  const [jobs, setJobs] = useState([])
  const [inventory, setInventory] = useState([])
  const [metrics, setMetrics] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const deferredSearch = useDeferredValue(searchTerm)

  useEffect(() => {
    async function load() {
      const [ticketData, jobData, inventoryData, slaMetrics] = await Promise.all([
        getTickets(),
        getTechnicianJobs(),
        getInventoryItems(),
        getSLAMetrics(),
      ])

      setTickets(ticketData)
      setJobs(jobData)
      setInventory(inventoryData)
      setMetrics(slaMetrics)
    }

    load()
  }, [])

  const filteredTickets = tickets.filter((ticket) => {
    const matchesStatus = statusFilter === 'All' || ticket.status === statusFilter
    const query = deferredSearch.trim().toLowerCase()
    const matchesQuery =
      !query ||
      ticket.category.toLowerCase().includes(query) ||
      ticket.district.toLowerCase().includes(query) ||
      ticket.reference.toLowerCase().includes(query) ||
      String(ticket.meterNumber ?? '').toLowerCase().includes(query) ||
      String(ticket.transformerId ?? '').toLowerCase().includes(query)

    return matchesStatus && matchesQuery
  })

  const summary = getTicketSummary(tickets)
  const categoryData = groupTicketsByCategory(tickets)
  const districtData = groupTicketsByDistrict(tickets)
  const outageTrend = getOutageTrend(tickets)
  const workload = getTechnicianWorkload(jobs)
  const alerts = getInventoryAlerts(inventory)

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Command center"
        title="Customer service, dispatch, and SLA posture in one view"
        description="This dashboard gives service agents and admins a utility-specific view into complaints, district pressure, dispatch load, and stock constraints."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Activity} label="Total tickets" value={summary.total} detail="All logged utility complaints" tone="navy" />
        <StatCard icon={FileWarning} label="Open tickets" value={summary.open} detail="Still awaiting full resolution" tone="teal" />
        <StatCard icon={CheckCircle2} label="Resolved tickets" value={summary.resolved} detail={`${metrics?.successRate ?? 0}% on-time success rate`} tone="amber" />
        <StatCard icon={AlertTriangle} label="SLA breached" value={summary.breached} detail="Immediate escalation candidates" tone="red" />
        <StatCard icon={MapPinned} label="Grouped outages" value={metrics?.groupedOutages ?? 0} detail="Transformer-level incident clusters" tone="teal" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <ChartCard title="Complaint mix" description="Top electricity service issue categories coming into the portal.">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={104} paddingAngle={4}>
                  {categoryData.map((entry, index) => (
                    <Cell key={entry.name} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <Panel className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Inventory alerts</p>
              <h3 className="mt-1 text-xl font-semibold">Low-stock watch</h3>
            </div>
            <Boxes className="size-5 text-amber-600" />
          </div>
          <div className="mt-5 space-y-4">
            {alerts.map((item) => (
              <div key={item.id} className="rounded-[22px] border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-950">{item.name}</p>
                <p className="mt-1 text-sm text-amber-800">
                  {item.quantity} {item.unit} remaining, reorder level {item.reorderLevel}
                </p>
              </div>
            ))}
            {!alerts.length ? (
              <div className="rounded-[22px] border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                All monitored materials are above their reorder threshold.
              </div>
            ) : null}
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <ChartCard title="Tickets by district" description="Operational load concentration across service areas.">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtData}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="district" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="tickets" radius={[8, 8, 0, 0]} fill="#0b2236" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Outage reports" description="Outage, transformer, and low-voltage tickets over time.">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={outageTrend}>
                <defs>
                  <linearGradient id="outageGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#18b4a0" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#18b4a0" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="date" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="outages" stroke="#18b4a0" fill="url(#outageGradient)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Technician workload" description="Assigned field jobs per technician.">
          <div className="space-y-4">
            {workload.map((entry) => (
              <div key={entry.technician}>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700">{entry.technician}</span>
                  <span className="text-slate-500">{entry.jobs} jobs</span>
                </div>
                <div className="h-3 rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[var(--esal-navy-950)] to-teal-500"
                    style={{ width: `${Math.min(entry.jobs * 20, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      <Panel className="p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-xl font-semibold">Ticket operations table</h3>
            <p className="mt-1 text-sm text-slate-500">Filter complaints by status, district, reference, or meter number.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative">
              <Filter className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search ticket, district, or transformer"
                className="field pl-11"
              />
            </label>
            <select className="field" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              {['All', 'Open', 'Assigned', 'In Progress', 'Escalated', 'Resolved'].map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>
      </Panel>

      <DataTable
        title="Recent complaint queue"
        description="Operational queue prepared for future Odoo helpdesk synchronization."
        rows={filteredTickets}
        columns={[
          { key: 'reference', header: 'Reference' },
          { key: 'customerName', header: 'Customer' },
          { key: 'district', header: 'District' },
          { key: 'transformerId', header: 'Transformer' },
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
            key: 'sla',
            header: 'SLA',
            render: (row) => <CountdownPill dueAt={row.dueAt} status={row.status} />,
          },
          {
            key: 'createdAt',
            header: 'Created',
            render: (row) => formatDateTime(row.createdAt),
          },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel className="p-6">
          <div className="flex items-center gap-3">
            <RadioTower className="size-5 text-teal-700" />
            <h3 className="text-xl font-semibold">Dispatch notes</h3>
          </div>
          <div className="mt-5 space-y-4">
            {jobs.map((job) => (
              <div key={job.jobId} className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={job.status} />
                  <CountdownPill dueAt={job.dueAt} status={job.status} />
                </div>
                <p className="mt-3 text-base font-semibold text-slate-900">
                  {job.issueType} at {job.customerLocation}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {job.technicianName} • {job.ticketReference}
                </p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="p-6">
          <h3 className="text-xl font-semibold">SLA posture snapshot</h3>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-[24px] bg-slate-950 p-5 text-white">
              <p className="text-sm text-slate-300">Success rate</p>
              <p className="mt-3 text-4xl font-semibold">{metrics?.successRate ?? 0}%</p>
            </div>
            <div className="rounded-[24px] border border-red-200 bg-red-50 p-5">
              <p className="text-sm text-red-700">Active breaches</p>
              <p className="mt-3 text-4xl font-semibold text-red-950">{metrics?.activeBreaches ?? 0}</p>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  )
}

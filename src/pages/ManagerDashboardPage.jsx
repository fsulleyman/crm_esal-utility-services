import {
  Cell,
  CartesianGrid,
  Legend,
  Pie,
  PieChart,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useEffect, useState } from 'react'
import { Gauge, Map, SmilePlus, TrendingUp, TriangleAlert, Waypoints } from 'lucide-react'
import ChartCard from '../components/charts/ChartCard'
import Panel from '../components/ui/Panel'
import SectionHeader from '../components/ui/SectionHeader'
import StatCard from '../components/ui/StatCard'
import { dailyComplaintSummary, districtPerformance, satisfactionBreakdown, technicians } from '../data/mockData'
import { getSLAMetrics, getTickets } from '../services/odooApi'
import { getSlaSuccessRate } from '../utils/dashboard'

const colors = ['#18b4a0', '#0b2236', '#f59e0b']

export default function ManagerDashboardPage() {
  const [tickets, setTickets] = useState([])
  const [metrics, setMetrics] = useState(null)

  useEffect(() => {
    async function load() {
      const [ticketData, slaMetrics] = await Promise.all([getTickets(), getSLAMetrics()])
      setTickets(ticketData)
      setMetrics(slaMetrics)
    }

    load()
  }, [])

  const unresolved = tickets.filter((ticket) => ticket.status !== 'Resolved').length
  const satisfactionScore = metrics?.averageCsat ?? 0
  const districtAverage = Math.round(
    districtPerformance.reduce((sum, entry) => sum + entry.sla, 0) / districtPerformance.length,
  )

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Management oversight"
        title="Performance view for SLA, dispatch health, and customer sentiment"
        description="This screen packages daily utility complaint performance into a format supervisors and managers can use for review meetings and operational escalation."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Gauge} label="SLA success rate" value={`${metrics?.successRate ?? getSlaSuccessRate(tickets)}%`} detail="Resolved within promised turnaround" tone="teal" />
        <StatCard icon={TriangleAlert} label="Unresolved complaints" value={unresolved} detail="All tickets still open or in progress" tone="red" />
        <StatCard icon={SmilePlus} label="Customer satisfaction" value={satisfactionScore ? `${satisfactionScore}/5` : 'Pending'} detail="Average CSAT from submitted ratings" tone="amber" />
        <StatCard icon={TrendingUp} label="First call resolution" value={`${metrics?.firstCallResolutionRate ?? 0}%`} detail="Tickets closed without repeated follow-up" tone="navy" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="Daily complaint summary" description="Incoming complaints versus daily resolutions.">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={dailyComplaintSummary}>
                <PolarGrid />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Radar name="Complaints" dataKey="complaints" stroke="#0b2236" fill="#0b2236" fillOpacity={0.22} />
                <Radar name="Resolved" dataKey="resolved" stroke="#18b4a0" fill="#18b4a0" fillOpacity={0.32} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Customer sentiment split" description="Management snapshot of current service satisfaction.">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={satisfactionBreakdown} dataKey="value" nameKey="name" outerRadius={110}>
                  {satisfactionBreakdown.map((entry, index) => (
                    <Cell key={entry.name} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Panel className="p-6">
          <div className="flex items-center gap-3">
            <Map className="size-5 text-teal-700" />
            <h3 className="text-xl font-semibold">Outage heatmap placeholder</h3>
          </div>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Reserve this space for GIS or feeder-zone outage mapping once the Odoo and network telemetry integrations are connected.
          </p>
          <div className="mt-6 rounded-[28px] bg-[radial-gradient(circle_at_20%_20%,rgba(24,180,160,0.3),transparent_18%),radial-gradient(circle_at_80%_35%,rgba(229,138,39,0.35),transparent_14%),radial-gradient(circle_at_55%_70%,rgba(204,73,63,0.3),transparent_16%),linear-gradient(135deg,#0b2236,#143552)] p-6 text-white">
            <div className="grid grid-cols-2 gap-4">
              {[
                ['Madina', 'Feeder instability'],
                ['Kasoa', 'Voltage complaints'],
                ['Tema', 'Billing + commercial'],
                ['Adenta', 'Outage escalation'],
              ].map(([district, issue]) => (
                <div key={district} className="rounded-[22px] border border-white/12 bg-white/8 p-4">
                  <p className="text-lg font-semibold">{district}</p>
                  <p className="mt-2 text-sm text-slate-200">{issue}</p>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        <ChartCard title="District performance" description="SLA and satisfaction performance by service district.">
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={districtPerformance}>
                <PolarGrid />
                <XAxis dataKey="district" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Radar name="SLA %" dataKey="sla" stroke="#18b4a0" fill="#18b4a0" fillOpacity={0.25} />
                <Radar name="Satisfaction x20" dataKey={(entry) => entry.satisfaction * 20} stroke="#0b2236" fill="#0b2236" fillOpacity={0.18} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel className="p-6">
          <h3 className="text-xl font-semibold">Technician performance</h3>
          <div className="mt-5 space-y-4">
            {technicians.map((technician) => (
              <div key={technician.id} className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-base font-semibold text-slate-900">{technician.name}</p>
                    <p className="mt-1 text-sm text-slate-500">{technician.role}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-slate-500">Performance score</p>
                    <p className="text-xl font-semibold text-slate-900">{technician.score}%</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="p-6">
          <h3 className="text-xl font-semibold">Executive notes</h3>
          <div className="mt-5 space-y-4 text-sm leading-7 text-slate-600">
            <div className="rounded-[24px] border border-slate-200 p-5">
              Adenta requires rapid intervention due to outage-driven SLA pressure and should remain on the morning escalation agenda.
            </div>
            <div className="rounded-[24px] border border-slate-200 p-5">
              Madina shows repeated metering and transformer-related complaints, making it a strong candidate for proactive feeder inspection.
            </div>
            <div className="rounded-[24px] border border-slate-200 p-5">
              Billing and commercial complaints remain concentrated around Tema and East Legon, suggesting a targeted customer care review.
            </div>
            <div className="rounded-[24px] border border-slate-200 p-5">
              Active grouped outages currently tracked: {metrics?.groupedOutages ?? 0}. Use the outage operations workspace for transformer-level coordination.
            </div>
          </div>
        </Panel>
      </div>

      <Panel className="p-6">
        <div className="flex items-center gap-3">
          <Waypoints className="size-5 text-teal-700" />
          <h3 className="text-xl font-semibold">Current operating summary</h3>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-500">Grouped outage incidents</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{metrics?.groupedOutages ?? 0}</p>
          </div>
          <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-500">District SLA benchmark</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{districtAverage}%</p>
          </div>
          <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-500">Customer satisfaction average</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{satisfactionScore ? `${satisfactionScore}/5` : 'Pending'}</p>
          </div>
        </div>
      </Panel>
    </div>
  )
}

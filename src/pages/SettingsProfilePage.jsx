import { useEffect, useState } from 'react'
import { Bell, Building2, DatabaseZap, LockKeyhole, UserRoundCog } from 'lucide-react'
import { internalNavigation } from '../data/mockData'
import DataTable from '../components/ui/DataTable'
import Panel from '../components/ui/Panel'
import SectionHeader from '../components/ui/SectionHeader'
import { getSLARules } from '../services/odooApi'

const accessRows = [
  { id: 1, role: 'Customers', access: 'Login, ticket creation, ticket tracking, complaint history' },
  { id: 2, role: 'Customer Service Agents', access: 'Complaint monitoring, SLA follow-up, district routing' },
  { id: 3, role: 'Technicians', access: 'Assigned jobs, status updates, photo capture, completion' },
  { id: 4, role: 'Supervisors / Managers', access: 'SLA analytics, district performance, outage monitoring' },
  { id: 5, role: 'System Admin', access: 'Integration settings, role permissions, API health, branding' },
]

export default function SettingsProfilePage() {
  const [slaRules, setSlaRules] = useState([])

  useEffect(() => {
    async function load() {
      setSlaRules(await getSLARules())
    }

    load()
  }, [])

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Settings"
        title="Company profile, access model, and integration readiness"
        description="This page frames how the frontend connects to Odoo and how different utility stakeholders will interact with the portal."
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel className="p-6">
          <div className="flex items-center gap-3">
            <Building2 className="size-5 text-teal-700" />
            <h3 className="text-xl font-semibold">Organisation profile</h3>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {[
              ['Company name', 'ESAL Utility Services'],
              ['Platform role', 'Customer service CRM frontend'],
              ['Backend ERP', 'Odoo'],
              ['Primary region', 'Greater Accra & Central service areas'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm text-slate-500">{label}</p>
                <p className="mt-2 font-semibold text-slate-900">{value}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="p-6">
          <div className="flex items-center gap-3">
            <DatabaseZap className="size-5 text-teal-700" />
            <h3 className="text-xl font-semibold">Odoo integration preparation</h3>
          </div>
          <div className="mt-5 space-y-4">
            {[
              'Customer records map to Odoo contacts and are enriched with utility overlays for meter, account, transformer, and GPS context.',
              'Complaint submissions map to Odoo helpdesk tickets with SLA policy linkage and transformer-aware outage grouping.',
              'Technician job actions map to field service and scheduling updates.',
              'Inventory preview maps to stock records, warehouse balances, and materials usage.',
            ].map((item) => (
              <div key={item} className="rounded-[22px] border border-slate-200 p-4 text-sm leading-7 text-slate-600">
                {item}
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
        <Panel className="p-6">
          <div className="flex items-center gap-3">
            <Bell className="size-5 text-teal-700" />
            <h3 className="text-xl font-semibold">Notifications & profile</h3>
          </div>
          <div className="mt-5 space-y-4">
            <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Signed in user</p>
              <p className="mt-2 text-lg font-semibold text-slate-900">Esi Boadi</p>
              <p className="text-sm text-slate-600">Service Operations Lead</p>
            </div>
            <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Alert routing</p>
              <p className="mt-2 font-semibold text-slate-900">SLA breaches, outage clusters, low-stock triggers</p>
            </div>
            <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Preferred channels</p>
              <p className="mt-2 font-semibold text-slate-900">Email, in-app alerts, WhatsApp escalation</p>
            </div>
          </div>
        </Panel>

        <DataTable
          title="Role access model"
          description="Access matrix for the core user groups in the utility CRM portal."
          rows={accessRows}
          columns={[
            { key: 'role', header: 'Role' },
            { key: 'access', header: 'Frontend access scope' },
          ]}
        />
      </div>

      <DataTable
        title="Live SLA matrix"
        description="Current policy rules used by the utility proxy to calculate due dates and escalation targets."
        rows={slaRules.map((rule) => ({ ...rule, id: rule.id }))}
        columns={[
          { key: 'category', header: 'Category' },
          { key: 'serviceZone', header: 'Service zone' },
          {
            key: 'hoursToResolve',
            header: 'Target',
            render: (row) => `${row.hoursToResolve} hrs`,
          },
          { key: 'escalationTarget', header: 'Escalation target' },
        ]}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel className="p-6">
          <div className="flex items-center gap-3">
            <UserRoundCog className="size-5 text-teal-700" />
            <h3 className="text-xl font-semibold">Internal navigation map</h3>
          </div>
          <div className="mt-5 space-y-3">
            {internalNavigation.map((item) => (
              <div key={item.path} className="rounded-[22px] border border-slate-200 bg-slate-50 px-4 py-4 text-sm font-semibold text-slate-700">
                {item.label}
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="p-6">
          <div className="flex items-center gap-3">
            <LockKeyhole className="size-5 text-teal-700" />
            <h3 className="text-xl font-semibold">Security and deployment notes</h3>
          </div>
          <div className="mt-5 space-y-4 text-sm leading-7 text-slate-600">
            <div className="rounded-[22px] border border-slate-200 p-4">
              Customer authentication can later be extended with OTP, meter PIN, or Odoo portal access tokens.
            </div>
            <div className="rounded-[22px] border border-slate-200 p-4">
              Internal dashboards are organised for role-based access control when linked to backend permissions.
            </div>
            <div className="rounded-[22px] border border-slate-200 p-4">
              The current service layer uses mock JSON data while preserving function signatures for future Odoo connectors.
            </div>
          </div>
        </Panel>
      </div>
    </div>
  )
}

import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Bolt,
  Clock3,
  MapPinned,
  PhoneCall,
  RadioTower,
  ShieldAlert,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { emergencyContacts, outageNotices, serviceCategories } from '../data/mockData'
import SectionHeader from '../components/ui/SectionHeader'
import Panel from '../components/ui/Panel'

const highlights = [
  {
    label: 'Tickets monitored against SLA',
    value: '24/7',
    icon: Clock3,
  },
  {
    label: 'Field dispatch visibility',
    value: 'Real-time',
    icon: RadioTower,
  },
  {
    label: 'Escalation-ready utility workflows',
    value: 'Odoo-ready',
    icon: BadgeCheck,
  },
]

export default function HomePage() {
  return (
    <div className="pb-20">
      <section className="section-shell pt-8">
        <div className="rounded-[30px] border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900 shadow-sm">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="font-semibold">Live outage notification</p>
                <p className="mt-1 text-amber-800">{outageNotices[0].message}</p>
              </div>
            </div>
            <Link to="/track" className="font-semibold text-amber-950 underline decoration-amber-300 underline-offset-4">
              Track active complaint
            </Link>
          </div>
        </div>
      </section>

      <section className="section-shell pt-8">
        <div className="panel overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(24,180,160,0.18),transparent_26%),linear-gradient(135deg,#071826_0%,#102c44_55%,#124b62_100%)] px-6 py-8 text-white md:px-10 md:py-12">
          <div className="grid gap-10 lg:grid-cols-[1.35fr_0.85fr]">
            <div>
              <span className="eyebrow border-white/20 bg-white/10 text-teal-100">Utility customer service portal</span>
              <h1 className="mt-6 max-w-3xl text-5xl font-semibold leading-tight text-white md:text-6xl">
                Modern electricity service support built for complaints, outages, and field dispatch.
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-slate-200 md:text-lg">
                ESAL Utility Services gives customers and operations teams a clean frontend to report faults, track SLA-backed complaints, coordinate technicians, and prepare for Odoo ERP integration.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/report" className="btn-alert">
                  <ShieldAlert className="size-4" />
                  Report an Issue
                </Link>
                <Link to="/track" className="btn-secondary border-white/10 bg-white/10 text-white hover:bg-white/18 hover:text-white">
                  Track Complaint
                  <ArrowRight className="size-4" />
                </Link>
                <Link to="/login" className="btn-secondary border-white/10 bg-white text-[var(--esal-navy-950)]">
                  Customer Login
                </Link>
              </div>

              <div className="mt-10 grid gap-4 sm:grid-cols-3">
                {highlights.map(({ label, value, icon: Icon }) => (
                  <div key={label} className="rounded-[24px] border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-slate-300">{label}</p>
                      <Icon className="size-4 text-teal-200" />
                    </div>
                    <p className="mt-5 text-2xl font-semibold">{value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="soft-panel p-6 text-slate-900">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-teal-800">Customer quick actions</p>
              <div className="mt-5 grid gap-4">
                {[
                  'Report prepaid token failure',
                  'Log low voltage or outage complaint',
                  'Track existing ticket using reference, meter, or phone',
                  'Request reconnection after payment',
                ].map((item) => (
                  <div key={item} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4">
                    <div className="rounded-2xl bg-teal-50 p-2 text-teal-700">
                      <Bolt className="size-4" />
                    </div>
                    <p className="text-sm font-medium text-slate-700">{item}</p>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-[24px] bg-slate-950 p-5 text-white">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-teal-200">Emergency support</p>
                    <p className="mt-2 text-lg font-semibold">Control room escalation window</p>
                  </div>
                  <PhoneCall className="size-5 text-teal-300" />
                </div>
                <p className="mt-3 text-sm text-slate-300">
                  Priority outage complaints are escalated to dispatch when feeder-level incidents are detected.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell pt-18">
        <SectionHeader
          eyebrow="Service categories"
          title="Utility-specific support, not a generic CRM front desk"
          description="The portal is shaped around electricity operations: meters, feeders, transformer incidents, billing disputes, and field dispatch execution."
        />

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {serviceCategories.map((category, index) => (
            <Panel key={category.title} className="p-6">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">0{index + 1}</span>
                <MapPinned className="size-5 text-teal-700" />
              </div>
              <h3 className="mt-6 text-2xl font-semibold">{category.title}</h3>
              <p className="mt-3 text-sm leading-7 text-slate-600">{category.description}</p>
            </Panel>
          ))}
        </div>
      </section>

      <section className="section-shell pt-18">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Panel className="p-7">
            <SectionHeader
              eyebrow="Operational promise"
              title="Designed for lecturer demos, manager reviews, and real utility workflows"
              description="The experience keeps the frontend focused on customer interaction and operational visibility, while Odoo remains the system of record for helpdesk, inventory, scheduling, and reporting."
            />
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                'Customer complaint intake with photo capture and reference generation',
                'SLA countdown visibility across customer, technician, and manager views',
                'Utility-specific dashboards for outages, low voltage, prepaid token issues, and field teams',
                'Odoo-ready API service layer for future XML-RPC, JSON-RPC, or REST connectors',
              ].map((point) => (
                <div key={point} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm leading-7 text-slate-700">
                  {point}
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="p-7">
            <p className="eyebrow">Emergency contacts</p>
            <h3 className="mt-5 text-2xl font-semibold">Reach the right team quickly</h3>
            <div className="mt-6 space-y-4">
              {emergencyContacts.map((contact) => (
                <div key={contact.label} className="rounded-2xl border border-slate-200 px-4 py-4">
                  <p className="text-sm text-slate-500">{contact.label}</p>
                  <p className="mt-1 text-lg font-semibold text-slate-900">{contact.value}</p>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </section>
    </div>
  )
}

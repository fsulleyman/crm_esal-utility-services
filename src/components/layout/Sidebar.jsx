import {
  BarChart3,
  Boxes,
  ClipboardList,
  MapPinned,
  Settings,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

const items = [
  { label: 'Admin Dashboard', path: '/admin', icon: ClipboardList },
  { label: 'Outage Operations', path: '/outages', icon: MapPinned },
  { label: 'Technician Dashboard', path: '/technician', icon: Wrench },
  { label: 'Manager Dashboard', path: '/manager', icon: BarChart3 },
  { label: 'Inventory Overview', path: '/inventory', icon: Boxes },
  { label: 'Settings / Profile', path: '/settings', icon: Settings },
]

export default function Sidebar() {
  return (
    <aside className="hidden w-76 shrink-0 flex-col border-r border-white/60 bg-[var(--esal-navy-950)] px-5 py-6 text-white xl:flex">
      <div className="rounded-[28px] border border-white/10 bg-white/6 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-teal-500/20 p-3 text-teal-200">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-teal-200">ESAL OPS</p>
            <h1 className="font-display text-xl font-semibold text-white">Utility CRM Workspace</h1>
          </div>
        </div>
        <p className="mt-4 text-sm leading-6 text-slate-300">
          Frontend operations layer for Odoo contacts, helpdesk, scheduling, inventory, and management reporting.
        </p>
      </div>

      <nav className="mt-8 space-y-2">
        {items.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                isActive
                  ? 'bg-white text-[var(--esal-navy-950)] shadow-lg'
                  : 'text-slate-200 hover:bg-white/8 hover:text-white'
              }`
            }
          >
            <Icon className="size-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto rounded-[28px] border border-white/10 bg-white/6 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-teal-200">Dispatch Status</p>
        <div className="mt-4 grid gap-4">
          <div>
            <p className="text-2xl font-semibold text-white">96%</p>
            <p className="text-sm text-slate-300">Field team acknowledgement within 15 minutes today</p>
          </div>
          <div className="h-2 rounded-full bg-white/10">
            <div className="h-full w-[96%] rounded-full bg-teal-400" />
          </div>
        </div>
      </div>
    </aside>
  )
}

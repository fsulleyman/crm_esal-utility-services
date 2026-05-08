import { Bell, ChevronDown, Search, UserCircle2 } from 'lucide-react'
import { useLocation } from 'react-router-dom'

const titles = {
  '/admin': 'Admin Dashboard',
  '/outages': 'Outage Operations',
  '/technician': 'Technician Dashboard',
  '/manager': 'Manager Dashboard',
  '/inventory': 'Inventory Overview',
  '/settings': 'Settings & Profile',
}

export default function Topbar() {
  const { pathname } = useLocation()

  return (
    <header className="sticky top-0 z-30 border-b border-white/70 bg-[var(--esal-gray-50)]/90 backdrop-blur-xl">
      <div className="flex flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-700">Operations workspace</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">{titles[pathname] ?? 'ESAL Workspace'}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-72 max-w-md flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                placeholder="Search tickets, meters, districts..."
                className="field pl-11"
              />
            </div>
            <button type="button" className="rounded-2xl border border-slate-200 bg-white p-3 text-slate-600">
              <Bell className="size-5" />
            </button>
            <button
              type="button"
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left shadow-sm"
            >
              <UserCircle2 className="size-8 text-teal-700" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Esi Boadi</p>
                <p className="text-xs text-slate-500">Service Operations Lead</p>
              </div>
              <ChevronDown className="size-4 text-slate-400" />
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}

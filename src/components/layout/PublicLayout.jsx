import { ArrowRight, Bolt, Menu, PhoneCall } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'

const navLinkClass = ({ isActive }) =>
  `rounded-full px-4 py-2 text-sm font-semibold transition ${
    isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`

export default function PublicLayout() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-white/70 bg-white/85 backdrop-blur-xl">
        <div className="section-shell flex items-center justify-between gap-4 py-4">
          <NavLink to="/" className="flex items-center gap-3">
            <div className="rounded-2xl bg-[var(--esal-navy-950)] p-2.5 text-white shadow-lg shadow-slate-900/20">
              <Bolt className="size-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-teal-700">ESAL Utility Services</p>
              <p className="text-sm text-slate-500">Customer Service & Operations Portal</p>
            </div>
          </NavLink>

          <nav className="hidden items-center gap-2 lg:flex">
            <NavLink to="/" className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/report" className={navLinkClass}>
              Report Issue
            </NavLink>
            <NavLink to="/track" className={navLinkClass}>
              Track Complaint
            </NavLink>
            <NavLink to="/login" className={navLinkClass}>
              Customer Login
            </NavLink>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <a href="tel:0302700111" className="btn-secondary">
              <PhoneCall className="size-4" />
              Emergency Line
            </a>
            <NavLink to="/report" className="btn-primary">
              Report an Issue
              <ArrowRight className="size-4" />
            </NavLink>
          </div>

          <button type="button" className="rounded-2xl border border-slate-200 p-3 text-slate-700 lg:hidden">
            <Menu className="size-5" />
          </button>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white/90">
        <div className="section-shell flex flex-col gap-4 py-8 text-sm text-slate-500 md:flex-row md:items-center md:justify-between">
          <p>ESAL Utility Services customer portal prepared for Odoo CRM, helpdesk, field service, and SLA workflows.</p>
          <div className="flex flex-wrap gap-4">
            <NavLink to="/admin" className="font-semibold text-slate-700">
              Operations View
            </NavLink>
            <NavLink to="/manager" className="font-semibold text-slate-700">
              Management View
            </NavLink>
          </div>
        </div>
      </footer>
    </div>
  )
}

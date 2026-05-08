import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import PublicLayout from './components/layout/PublicLayout'

const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'))
const CustomerDashboardPage = lazy(() => import('./pages/CustomerDashboardPage'))
const CustomerLoginPage = lazy(() => import('./pages/CustomerLoginPage'))
const HomePage = lazy(() => import('./pages/HomePage'))
const InventoryOverviewPage = lazy(() => import('./pages/InventoryOverviewPage'))
const ManagerDashboardPage = lazy(() => import('./pages/ManagerDashboardPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const OutageOperationsPage = lazy(() => import('./pages/OutageOperationsPage'))
const ReportComplaintPage = lazy(() => import('./pages/ReportComplaintPage'))
const SettingsProfilePage = lazy(() => import('./pages/SettingsProfilePage'))
const TechnicianDashboardPage = lazy(() => import('./pages/TechnicianDashboardPage'))
const TrackComplaintPage = lazy(() => import('./pages/TrackComplaintPage'))

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--esal-gray-50)] px-4">
      <div className="panel px-8 py-6 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">ESAL Utility Services</p>
        <p className="mt-3 text-slate-600">Loading workspace...</p>
      </div>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<CustomerLoginPage />} />
            <Route path="/customer" element={<CustomerDashboardPage />} />
            <Route path="/report" element={<ReportComplaintPage />} />
            <Route path="/track" element={<TrackComplaintPage />} />
          </Route>

          <Route element={<AppShell />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/technician" element={<TechnicianDashboardPage />} />
            <Route path="/manager" element={<ManagerDashboardPage />} />
            <Route path="/outages" element={<OutageOperationsPage />} />
            <Route path="/inventory" element={<InventoryOverviewPage />} />
            <Route path="/settings" element={<SettingsProfilePage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App

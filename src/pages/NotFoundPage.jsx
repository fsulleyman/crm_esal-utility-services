import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="panel max-w-xl p-10 text-center">
        <p className="eyebrow">404</p>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight">Page not found</h1>
        <p className="mt-4 text-slate-600">
          The route you requested is not available in the current ESAL frontend prototype.
        </p>
        <Link to="/" className="btn-primary mt-8">
          <ArrowLeft className="size-4" />
          Return to home
        </Link>
      </div>
    </div>
  )
}

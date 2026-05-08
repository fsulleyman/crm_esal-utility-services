import { ArrowRight, BadgeInfo, CreditCard, Phone, Search } from 'lucide-react'
import { startTransition, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authenticateCustomer, getCustomers } from '../services/odooApi'
import { Field, Input } from '../components/forms/FormField'
import Panel from '../components/ui/Panel'
import SectionHeader from '../components/ui/SectionHeader'

export default function CustomerLoginPage() {
  const navigate = useNavigate()
  const [customers, setCustomers] = useState([])
  const [identifier, setIdentifier] = useState('')
  const [error, setError] = useState('')
  const [isChecking, setIsChecking] = useState(false)

  useEffect(() => {
    async function loadCustomers() {
      setCustomers(await getCustomers())
    }

    loadCustomers()
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    setIsChecking(true)
    const customer = await authenticateCustomer(identifier)

    if (!customer) {
      setError('No account was matched. Try one of the sample meter numbers or phone numbers below.')
      setIsChecking(false)
      return
    }

    startTransition(() => {
      navigate(`/customer?lookup=${encodeURIComponent(customer.meterNumber || customer.phoneNumber || customer.name)}`)
    })
    setIsChecking(false)
  }

  return (
    <div className="section-shell py-10">
      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <Panel className="p-7">
          <SectionHeader
            eyebrow="Customer portal"
            title="Log in with meter number or phone number"
            description="Customers can review account details, submit electricity-related complaints, view complaint history, and track resolution progress."
          />

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <Field
              label="Meter number or phone number"
              required
              hint="Example: ESAL-000123 or +233240000000"
            >
              <Input
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                placeholder="Enter meter number or phone number"
              />
            </Field>

            {error ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <button type="submit" className="btn-primary w-full" disabled={isChecking}>
              <Search className="size-4" />
              {isChecking ? 'Checking account...' : 'Access customer dashboard'}
            </button>
          </form>

          <div className="mt-8 rounded-[24px] border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-start gap-3">
              <BadgeInfo className="mt-0.5 size-5 text-teal-700" />
              <p className="text-sm leading-7 text-slate-600">
                This login is prepared for future customer authentication against Odoo contacts and utility account records.
              </p>
            </div>
          </div>
        </Panel>

        <Panel className="p-7">
          <p className="eyebrow">Sample accounts</p>
          <h3 className="mt-5 text-2xl font-semibold">Demo-ready customer records</h3>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Use any of the sample accounts below to enter the portal and explore ticket history, account details, and complaint workflows.
          </p>

          <div className="mt-6 grid gap-4">
            {customers.map((customer) => (
              <button
                key={customer.id}
                type="button"
                onClick={() =>
                  navigate(
                    `/customer?lookup=${encodeURIComponent(
                      customer.meterNumber || customer.phoneNumber || customer.name,
                    )}`,
                  )
                }
                className="flex flex-col gap-3 rounded-[24px] border border-slate-200 bg-white px-5 py-5 text-left transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-lg font-semibold text-slate-900">{customer.name}</p>
                    <p className="mt-1 text-sm text-slate-500">{customer.address}</p>
                  </div>
                  <ArrowRight className="size-5 text-slate-400" />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                    <div className="mb-2 flex items-center gap-2 text-slate-500">
                      <CreditCard className="size-4" />
                      Meter
                    </div>
                    <p className="font-semibold text-slate-900">{customer.meterNumber ?? 'Not yet configured'}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                    <div className="mb-2 flex items-center gap-2 text-slate-500">
                      <Phone className="size-4" />
                      Phone
                    </div>
                    <p className="font-semibold text-slate-900">{customer.phoneNumber}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                    <p className="mb-2 text-slate-500">Account type</p>
                    <p className="font-semibold text-slate-900">{customer.accountType}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  )
}

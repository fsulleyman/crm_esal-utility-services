import { Clock3, Search, UserRoundSearch, Waypoints } from 'lucide-react'
import { startTransition, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Field, Input, TextArea } from '../components/forms/FormField'
import CountdownPill from '../components/ui/CountdownPill'
import Panel from '../components/ui/Panel'
import PriorityBadge from '../components/ui/PriorityBadge'
import SectionHeader from '../components/ui/SectionHeader'
import StatusBadge from '../components/ui/StatusBadge'
import { getTicketByReference, getTickets, submitTicketFeedback } from '../services/odooApi'
import { formatDateTime } from '../utils/formatters'

function digitsOnly(value) {
  return String(value ?? '').replace(/\D/g, '')
}

export default function TrackComplaintPage() {
  const [searchParams] = useSearchParams()
  const [form, setForm] = useState({
    reference: searchParams.get('reference') ?? '',
    meterNumber: '',
    phoneNumber: '',
  })
  const [ticket, setTicket] = useState(null)
  const [message, setMessage] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [feedback, setFeedback] = useState({ rating: '5', comment: '' })
  const [feedbackMessage, setFeedbackMessage] = useState('')

  useEffect(() => {
    if (!searchParams.get('reference')) {
      return
    }

    async function loadTicket() {
      const found = await getTicketByReference(searchParams.get('reference'))
      startTransition(() => setTicket(found))
    }

    loadTicket()
  }, [searchParams])

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setIsSearching(true)

    let foundTicket = null

    if (form.reference) {
      foundTicket = await getTicketByReference(form.reference)
    } else {
      const tickets = await getTickets()
      foundTicket = tickets.find(
        (entry) =>
          (form.meterNumber && entry.meterNumber === form.meterNumber) ||
          (form.phoneNumber && digitsOnly(entry.phoneNumber) === digitsOnly(form.phoneNumber)),
      )
    }

    startTransition(() => {
      if (!foundTicket) {
        setTicket(null)
        setMessage('No complaint was found with those details.')
        return
      }

      setTicket(foundTicket)
    })
    setIsSearching(false)
  }

  async function handleFeedbackSubmit(event) {
    event.preventDefault()
    if (!ticket) {
      return
    }

    const updated = await submitTicketFeedback(ticket.reference, {
      rating: Number(feedback.rating),
      comment: feedback.comment,
    })
    setTicket(updated)
    setFeedbackMessage('Customer feedback recorded successfully.')
  }

  return (
    <div className="section-shell py-10">
      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Panel className="p-7">
          <SectionHeader
            eyebrow="Ticket tracking"
            title="Track complaint progress using ticket, meter, or phone"
            description="Customers can independently check ticket status, SLA timing, assigned team, and latest resolution notes."
          />

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <Field label="Ticket number">
              <Input value={form.reference} onChange={(event) => updateField('reference', event.target.value)} placeholder="ESAL-TK-2401" />
            </Field>
            <Field label="Meter number">
              <Input value={form.meterNumber} onChange={(event) => updateField('meterNumber', event.target.value)} placeholder="ESAL-000123" />
            </Field>
            <Field label="Phone number">
              <Input value={form.phoneNumber} onChange={(event) => updateField('phoneNumber', event.target.value)} placeholder="0244000123" />
            </Field>

            {message ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {message}
              </div>
            ) : null}

            <button type="submit" className="btn-primary w-full" disabled={isSearching}>
              <Search className="size-4" />
              {isSearching ? 'Checking complaint...' : 'Track complaint'}
            </button>
          </form>
        </Panel>

        <Panel className="p-7">
          {ticket ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={ticket.status} />
                <PriorityBadge priority={ticket.priority} />
                <CountdownPill dueAt={ticket.dueAt} status={ticket.status} />
              </div>
              <h3 className="mt-5 text-3xl font-semibold">{ticket.reference}</h3>
              <p className="mt-2 text-base text-slate-600">
                {ticket.category} for {ticket.customerName}
              </p>

              <div className="mt-8 grid gap-4 md:grid-cols-2">
                {[ 
                  ['Ticket status', ticket.status],
                  ['SLA deadline', formatDateTime(ticket.dueAt)],
                  ['Assigned team', ticket.assignedTeam],
                  ['Technician status', ticket.technicianStatus],
                  ['Date created', formatDateTime(ticket.createdAt)],
                  ['Meter number', ticket.meterNumber],
                  ['Account number', ticket.accountNumber],
                  ['Channel', ticket.channel],
                  ['Transformer ID', ticket.transformerId],
                  ['Service zone', ticket.serviceZone],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm text-slate-500">{label}</p>
                    <p className="mt-2 text-base font-semibold text-slate-900">{value}</p>
                  </div>
                ))}
              </div>

              {ticket.outageGroup ? (
                <div className="mt-6 rounded-[24px] border border-teal-200 bg-teal-50 p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-teal-700">
                    <Waypoints className="size-4" />
                    Bulk outage grouping
                  </div>
                  <p className="mt-3 text-sm leading-7 text-teal-900">
                    Group {ticket.outageGroup.groupId} is tracking this transformer-level incident. Linked customers: {ticket.outageGroup.linkedCustomersCount}.
                  </p>
                </div>
              ) : null}

              <div className="mt-6 rounded-[24px] border border-slate-200 p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-teal-700">
                  <Clock3 className="size-4" />
                  Resolution notes
                </div>
                <p className="mt-3 text-sm leading-7 text-slate-600">{ticket.resolutionNotes}</p>
              </div>

              <div className="mt-6 rounded-[24px] border border-slate-200 p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-teal-700">
                  <Clock3 className="size-4" />
                  Evidence log
                </div>
                <div className="mt-4 space-y-3">
                  {(ticket.evidence ?? []).map((entry) => (
                    <a
                      key={entry.id}
                      href={entry.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-700"
                    >
                      <p className="font-semibold text-slate-900">{entry.label}</p>
                      <p className="mt-1 text-slate-600">{entry.originalName}</p>
                    </a>
                  ))}
                  {!ticket.evidence?.length ? (
                    <p className="text-sm text-slate-500">No customer or technician evidence has been uploaded yet.</p>
                  ) : null}
                </div>
              </div>

              <div className="mt-6 rounded-[24px] border border-slate-200 p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-teal-700">
                  <Clock3 className="size-4" />
                  Communication history
                </div>
                <div className="mt-4 space-y-3">
                  {(ticket.communicationLog ?? []).map((entry) => (
                    <div key={entry.id} className="rounded-2xl bg-slate-50 px-4 py-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                        <span>{entry.channel}</span>
                        <span>{entry.template.replaceAll('_', ' ')}</span>
                        <span>{formatDateTime(entry.at)}</span>
                      </div>
                      <p className="mt-2 text-sm leading-7 text-slate-700">{entry.message}</p>
                    </div>
                  ))}
                </div>
              </div>

              {ticket.status === 'Resolved' ? (
                <div className="mt-6 rounded-[24px] border border-slate-200 p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-teal-700">
                    <Clock3 className="size-4" />
                    Customer satisfaction
                  </div>
                  {ticket.customerFeedback ? (
                    <div className="mt-4 rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-700">
                      <p className="font-semibold text-slate-900">
                        Rated {ticket.customerFeedback.rating}/5
                      </p>
                      <p className="mt-2 leading-7 text-slate-600">{ticket.customerFeedback.comment || 'No written comment.'}</p>
                    </div>
                  ) : (
                    <form className="mt-4 space-y-4" onSubmit={handleFeedbackSubmit}>
                      <Field label="Service rating">
                        <select
                          className="field"
                          value={feedback.rating}
                          onChange={(event) => setFeedback((current) => ({ ...current, rating: event.target.value }))}
                        >
                          {['5', '4', '3', '2', '1'].map((rating) => (
                            <option key={rating} value={rating}>
                              {rating} / 5
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Customer comment">
                        <TextArea
                          value={feedback.comment}
                          onChange={(event) => setFeedback((current) => ({ ...current, comment: event.target.value }))}
                          placeholder="Share how the service experience went."
                        />
                      </Field>
                      <button type="submit" className="btn-primary">
                        Submit rating
                      </button>
                    </form>
                  )}
                  {feedbackMessage ? (
                    <p className="mt-4 text-sm text-teal-700">{feedbackMessage}</p>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : (
            <div className="flex min-h-96 flex-col items-center justify-center rounded-[24px] border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <div className="rounded-full bg-white p-4 text-teal-700 shadow-sm">
                <UserRoundSearch className="size-7" />
              </div>
              <h3 className="mt-5 text-2xl font-semibold">Complaint details will appear here</h3>
              <p className="mt-3 max-w-lg text-sm leading-7 text-slate-600">
                Enter a ticket reference, meter number, or phone number to view the current complaint stage and assigned operational team.
              </p>
            </div>
          )}
        </Panel>
      </div>
    </div>
  )
}

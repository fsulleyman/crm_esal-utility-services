import { Camera, CheckCircle2, Send } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Field, Input, Select, TextArea } from '../components/forms/FormField'
import Panel from '../components/ui/Panel'
import SectionHeader from '../components/ui/SectionHeader'
import { issueCategories, issueSubcategories } from '../data/mockData'
import { createTicket, getTicketByReference, uploadEvidence } from '../services/odooApi'

const initialForm = {
  meterNumber: '',
  phoneNumber: '',
  channel: 'Customer Portal',
  category: 'Outage',
  subCategory: issueSubcategories.Outage[0],
  district: '',
  description: '',
  preferredContactMethod: 'Phone Call',
  location: '',
  photo: null,
}

export default function ReportComplaintPage() {
  const [searchParams] = useSearchParams()
  const [form, setForm] = useState({
    ...initialForm,
    meterNumber: searchParams.get('meter') ?? '',
  })
  const [createdTicket, setCreatedTicket] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const subcategories = issueSubcategories[form.category] ?? []

  function updateField(name, value) {
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'category' ? { subCategory: issueSubcategories[value][0] } : {}),
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setSubmitError('')

    try {
      const ticket = await createTicket(form)
      let nextTicket = ticket

      if (ticket?.reference && form.photo) {
        await uploadEvidence(ticket.reference, 'customer', form.photo, `${form.category} customer evidence`)
        nextTicket = (await getTicketByReference(ticket.reference)) ?? ticket
      }

      setCreatedTicket(nextTicket)
      setForm({
        ...initialForm,
        meterNumber: form.meterNumber,
      })
    } catch (error) {
      setSubmitError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="section-shell py-10">
      <div className="grid gap-6 xl:grid-cols-[1fr_0.82fr]">
        <Panel className="p-7">
          <SectionHeader
            eyebrow="Complaint intake"
            title="Report electricity service complaints cleanly and quickly"
            description="This form is tailored to utility operations, with issue categorisation designed for outages, metering faults, billing disputes, and field dispatch."
          />

          <form className="mt-8 grid gap-5 md:grid-cols-2" onSubmit={handleSubmit}>
            <Field label="Meter number" required>
              <Input value={form.meterNumber} onChange={(event) => updateField('meterNumber', event.target.value)} />
            </Field>
            <Field label="Phone number" required>
              <Input value={form.phoneNumber} onChange={(event) => updateField('phoneNumber', event.target.value)} />
            </Field>
            <Field label="Channel" required>
              <Select value={form.channel} onChange={(event) => updateField('channel', event.target.value)}>
                {['Customer Portal', 'Call', 'WhatsApp', 'USSD', 'Walk-in'].map((channel) => (
                  <option key={channel}>{channel}</option>
                ))}
              </Select>
            </Field>
            <Field label="Issue category" required>
              <Select value={form.category} onChange={(event) => updateField('category', event.target.value)}>
                {issueCategories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </Select>
            </Field>
            <Field label="Sub-category" required>
              <Select value={form.subCategory} onChange={(event) => updateField('subCategory', event.target.value)}>
                {subcategories.map((subCategory) => (
                  <option key={subCategory}>{subCategory}</option>
                ))}
              </Select>
            </Field>
            <Field label="Location / district" required>
              <Input value={form.district} onChange={(event) => updateField('district', event.target.value)} placeholder="Madina, Kasoa, Tema..." />
            </Field>
            <Field label="Preferred contact method" required>
              <Select
                value={form.preferredContactMethod}
                onChange={(event) => updateField('preferredContactMethod', event.target.value)}
              >
                {['Phone Call', 'SMS', 'WhatsApp', 'Email'].map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </Select>
            </Field>
            <div className="md:col-span-2">
              <Field label="Detailed location" required hint="Street, landmark, or transformer area">
                <Input value={form.location} onChange={(event) => updateField('location', event.target.value)} />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field label="Description" required>
                <TextArea
                  value={form.description}
                  onChange={(event) => updateField('description', event.target.value)}
                  placeholder="Describe the electricity issue, what happened, and when it started."
                />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field label="Photo upload" hint="Upload meter, fault point, or outage evidence">
                <Input type="file" accept="image/*" onChange={(event) => updateField('photo', event.target.files?.[0] ?? null)} />
              </Field>
            </div>

            <div className="md:col-span-2 flex flex-col gap-3 sm:flex-row">
              <button type="submit" className="btn-primary" disabled={submitting}>
                <Send className="size-4" />
                {submitting ? 'Submitting complaint...' : 'Submit complaint'}
              </button>
              <Link to="/track" className="btn-secondary">
                Track complaint instead
              </Link>
            </div>

            {submitError ? (
              <div className="md:col-span-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {submitError}
              </div>
            ) : null}
          </form>
        </Panel>

        <div className="space-y-6">
          <Panel className="p-7">
            <p className="eyebrow">Prepared for Odoo</p>
            <h3 className="mt-5 text-2xl font-semibold">What gets handed to the backend</h3>
            <div className="mt-6 space-y-4 text-sm leading-7 text-slate-600">
              <p>Customer meter and phone identifiers map to Odoo contacts and utility account records.</p>
              <p>Complaint categories are structured for helpdesk ticket creation, SLA policy mapping, and technician dispatch.</p>
              <p>Location, media uploads, and contact preference are ready for future XML-RPC, JSON-RPC, or REST submission workflows.</p>
            </div>
          </Panel>

          <Panel className="p-7">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-teal-50 p-3 text-teal-700">
                <Camera className="size-5" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Customer evidence capture</p>
                <p className="text-lg font-semibold text-slate-900">
                  {form.photo?.name ?? 'No fault photo selected yet'}
                </p>
              </div>
            </div>
          </Panel>

          {createdTicket ? (
            <Panel className="border border-emerald-200 bg-emerald-50 p-7">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-5 text-emerald-700" />
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">Ticket created</p>
                  <h3 className="mt-2 text-2xl font-semibold text-emerald-950">{createdTicket.reference}</h3>
                  <p className="mt-3 text-sm leading-7 text-emerald-900">
                    {createdTicket.groupedIntoExisting
                      ? 'Your report has been linked to an existing transformer-level outage ticket so the area can be handled as one incident.'
                      : 'The complaint has been logged and is ready to flow into Odoo helpdesk processing.'}
                  </p>
                  {createdTicket.customerEvidence?.length ? (
                    <div className="mt-4 rounded-2xl border border-emerald-300 bg-white/70 px-4 py-3 text-sm text-emerald-900">
                      Customer fault evidence uploaded successfully and attached to this complaint.
                    </div>
                  ) : null}
                  {createdTicket.groupedIntoExisting ? (
                    <div className="mt-4 rounded-2xl border border-emerald-300 bg-white/70 px-4 py-3 text-sm text-emerald-900">
                      Transformer grouping active. Linked customers on this outage group: {createdTicket.linkedCustomersCount}
                    </div>
                  ) : null}
                  <Link to={`/track?reference=${createdTicket.reference}`} className="btn-primary mt-6">
                    Track this complaint
                  </Link>
                </div>
              </div>
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  )
}

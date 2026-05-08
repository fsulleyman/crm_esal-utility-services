import { Camera, CheckCheck, ClipboardList, MapPin, PackagePlus, RefreshCw, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Field, Input, TextArea } from '../components/forms/FormField'
import { getTechnicianJobs, updateTechnicianJob, uploadEvidence } from '../services/odooApi'
import CountdownPill from '../components/ui/CountdownPill'
import Panel from '../components/ui/Panel'
import SectionHeader from '../components/ui/SectionHeader'
import StatusBadge from '../components/ui/StatusBadge'

function buildDrafts(jobs) {
  return Object.fromEntries(
    jobs.map((job) => [
      job.jobId,
      {
        materialsUsed: (job.materialsUsed ?? []).join(', '),
        resolutionComment: job.resolutionComment ?? '',
        teamVehicle: job.teamVehicle ?? '',
        firstCallResolution: job.firstCallResolution ?? false,
        beforeFile: null,
        afterFile: null,
      },
    ]),
  )
}

export default function TechnicianDashboardPage() {
  const [jobs, setJobs] = useState([])
  const [drafts, setDrafts] = useState({})
  const [activeJobId, setActiveJobId] = useState('')
  const [message, setMessage] = useState('')

  async function loadJobs() {
    const data = await getTechnicianJobs()
    setJobs(data)
    setDrafts((current) => {
      const next = buildDrafts(data)
      return Object.fromEntries(
        Object.entries(next).map(([jobId, draft]) => [
          jobId,
          {
            ...draft,
            ...(current[jobId] ?? {}),
          },
        ]),
      )
    })
  }

  useEffect(() => {
    loadJobs()
  }, [])

  function updateDraft(jobId, field, value) {
    setDrafts((current) => ({
      ...current,
      [jobId]: {
        ...current[jobId],
        [field]: value,
      },
    }))
  }

  async function submitStatus(job, status) {
    setActiveJobId(job.jobId)
    setMessage('')
    const draft = drafts[job.jobId] ?? {}
    const updated = await updateTechnicianJob(job.jobId, {
      status,
      teamVehicle: draft.teamVehicle,
      resolutionComment: draft.resolutionComment,
      firstCallResolution: draft.firstCallResolution,
      materialsUsed: String(draft.materialsUsed ?? '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    })

    setJobs((current) => current.map((entry) => (entry.jobId === job.jobId ? updated : entry)))
    setMessage(status === 'Completed' ? `${job.ticketReference} marked completed.` : `${job.ticketReference} updated.`)
    setActiveJobId('')
    await loadJobs()
  }

  async function uploadJobEvidence(job, kind) {
    const draft = drafts[job.jobId] ?? {}
    const file = kind === 'before' ? draft.beforeFile : draft.afterFile

    if (!file) {
      setMessage(`Choose a ${kind} photo first for ${job.ticketReference}.`)
      return
    }

    setActiveJobId(job.jobId)
    await uploadEvidence(job.ticketReference, kind, file, `${job.issueType} ${kind} evidence`)
    updateDraft(job.jobId, kind === 'before' ? 'beforeFile' : 'afterFile', null)
    setMessage(`${kind === 'before' ? 'Before' : 'After'} evidence uploaded for ${job.ticketReference}.`)
    setActiveJobId('')
    await loadJobs()
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Field execution"
        title="Mobile-friendly work queue for technicians"
        description="Jobs are arranged around meter numbers, site location, required materials, and deadline awareness so field teams can act quickly on utility complaints."
      />

      {message ? (
        <div className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800">
          {message}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-2 2xl:grid-cols-3">
        {jobs.map((job) => (
          <Panel key={job.jobId} className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={job.status} />
              <CountdownPill dueAt={job.dueAt} status={job.status} />
            </div>

            <h3 className="mt-5 text-2xl font-semibold">{job.issueType}</h3>
            <p className="mt-1 text-sm text-slate-500">{job.ticketReference}</p>

            <div className="mt-6 space-y-4">
              <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <ClipboardList className="mt-0.5 size-4 text-teal-700" />
                <div>
                  <p className="text-sm text-slate-500">Customer</p>
                  <p className="font-semibold text-slate-900">{job.customerName}</p>
                  <p className="text-sm text-slate-600">
                    Meter {job.meterNumber ?? 'Pending'} - Account {job.accountNumber ?? 'Pending'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <MapPin className="mt-0.5 size-4 text-teal-700" />
                <div>
                  <p className="text-sm text-slate-500">Customer location</p>
                  <p className="font-semibold text-slate-900">{job.customerLocation}</p>
                  <p className="text-sm text-slate-600">{job.transformerId} - {job.serviceZone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <PackagePlus className="mt-0.5 size-4 text-teal-700" />
                <div>
                  <p className="text-sm text-slate-500">Materials required</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {job.materialsRequired.map((material) => (
                      <span key={material} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                        {material}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-4">
              <Field label="Team vehicle">
                <Input
                  value={drafts[job.jobId]?.teamVehicle ?? ''}
                  onChange={(event) => updateDraft(job.jobId, 'teamVehicle', event.target.value)}
                />
              </Field>

              <Field label="Materials used" hint="Comma-separated list">
                <Input
                  value={drafts[job.jobId]?.materialsUsed ?? ''}
                  onChange={(event) => updateDraft(job.jobId, 'materialsUsed', event.target.value)}
                  placeholder="11kV fuse links, safety helmet"
                />
              </Field>

              <Field label="Resolution / field note">
                <TextArea
                  value={drafts[job.jobId]?.resolutionComment ?? ''}
                  onChange={(event) => updateDraft(job.jobId, 'resolutionComment', event.target.value)}
                  placeholder="Describe the repair action or inspection result."
                />
              </Field>

              <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={drafts[job.jobId]?.firstCallResolution ?? false}
                  onChange={(event) => updateDraft(job.jobId, 'firstCallResolution', event.target.checked)}
                />
                Mark as first call resolution
              </label>
            </div>

            <div className="mt-6 rounded-[22px] border border-slate-200 p-4">
              <p className="text-sm font-semibold text-slate-700">Evidence capture</p>

              <div className="mt-4 grid gap-4">
                <Field label="Before photo">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={(event) => updateDraft(job.jobId, 'beforeFile', event.target.files?.[0] ?? null)}
                  />
                </Field>
                <button
                  type="button"
                  className="btn-secondary justify-center"
                  disabled={activeJobId === job.jobId}
                  onClick={() => uploadJobEvidence(job, 'before')}
                >
                  <Camera className="size-4" />
                  Upload before photo
                </button>

                <Field label="After photo">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={(event) => updateDraft(job.jobId, 'afterFile', event.target.files?.[0] ?? null)}
                  />
                </Field>
                <button
                  type="button"
                  className="btn-secondary justify-center"
                  disabled={activeJobId === job.jobId}
                  onClick={() => uploadJobEvidence(job, 'after')}
                >
                  <Camera className="size-4" />
                  Upload after photo
                </button>

                <div className="rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-700">
                  <p className="font-semibold text-slate-900">Stored evidence</p>
                  <div className="mt-3 space-y-2">
                    {[...(job.customerEvidence ?? []), ...(job.beforeEvidence ?? []), ...(job.afterEvidence ?? [])].map((item) => (
                      <a key={item.id} href={item.url} target="_blank" rel="noreferrer" className="block text-teal-700 underline">
                        {item.kind.toUpperCase()} - {item.originalName}
                      </a>
                    ))}
                    {!job.customerEvidence?.length && !job.beforeEvidence?.length && !job.afterEvidence?.length ? (
                      <p className="text-slate-500">No evidence uploaded yet.</p>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                className="btn-secondary justify-center"
                disabled={activeJobId === job.jobId}
                onClick={() => submitStatus(job, 'In Progress')}
              >
                <RefreshCw className="size-4" />
                Start / update job
              </button>
              <button
                type="button"
                className="btn-primary justify-center"
                disabled={activeJobId === job.jobId}
                onClick={() => submitStatus(job, 'Completed')}
              >
                <CheckCheck className="size-4" />
                Mark as completed
              </button>
              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <Truck className="size-4 text-teal-700" />
                Vehicle assignment: {drafts[job.jobId]?.teamVehicle || job.teamVehicle}
              </div>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  )
}

import Panel from './Panel'

export default function StatCard({ icon: Icon, label, value, detail, tone = 'teal' }) {
  const toneMap = {
    teal: 'from-teal-500/12 to-teal-50 text-teal-800',
    navy: 'from-slate-900/10 to-slate-50 text-slate-900',
    red: 'from-red-500/12 to-red-50 text-red-700',
    amber: 'from-amber-500/12 to-amber-50 text-amber-700',
  }

  return (
    <Panel className={`overflow-hidden bg-gradient-to-br ${toneMap[tone]} p-5`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight">{value}</p>
          {detail ? <p className="mt-2 text-sm text-slate-500">{detail}</p> : null}
        </div>
        {Icon ? (
          <div className="rounded-2xl bg-white/80 p-3 text-current shadow-sm">
            <Icon className="size-5" />
          </div>
        ) : null}
      </div>
    </Panel>
  )
}

import Panel from '../ui/Panel'

export default function ChartCard({ title, description, children }) {
  return (
    <Panel className="p-6">
      <div className="mb-5">
        <h3 className="text-lg font-semibold">{title}</h3>
        {description ? <p className="mt-1 text-sm text-slate-500">{description}</p> : null}
      </div>
      {children}
    </Panel>
  )
}

export function Field({ label, hint, required = false, children }) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-semibold text-slate-700">
        {label}
        {required ? <span className="ml-1 text-red-600">*</span> : null}
      </span>
      {children}
      {hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
    </label>
  )
}

export function Input(props) {
  return <input className="field" {...props} />
}

export function Select(props) {
  return <select className="field appearance-none" {...props} />
}

export function TextArea(props) {
  return <textarea className="field min-h-32 resize-y" {...props} />
}

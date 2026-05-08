import { getStatusTone } from '../../utils/formatters'

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getStatusTone(status)}`}
    >
      {status}
    </span>
  )
}

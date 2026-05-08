import { getPriorityTone } from '../../utils/formatters'

export default function PriorityBadge({ priority }) {
  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getPriorityTone(priority)}`}
    >
      {priority} priority
    </span>
  )
}

import { cn, formatCountdown, getSlaTone } from '../../utils/formatters'

export default function CountdownPill({ dueAt, status, className = '' }) {
  return (
    <span
      className={cn(
        'inline-flex rounded-full border px-3 py-1 text-xs font-semibold',
        getSlaTone(dueAt, status),
        className,
      )}
    >
      {formatCountdown(dueAt)}
    </span>
  )
}

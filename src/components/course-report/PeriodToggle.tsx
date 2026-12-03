import type { AdminLlmUsageDays } from '../../api/queries'
import { DAY_OPTIONS, periodLabel } from './course-report-format'

export function PeriodToggle({ days, onChange }: { days: AdminLlmUsageDays; onChange: (days: AdminLlmUsageDays) => void }) {
  return (
    <div role="group" aria-label="조회 기간" className="flex flex-wrap gap-1">
      {DAY_OPTIONS.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={days === option}
          onClick={() => onChange(option)}
          className={
            'min-h-11 cursor-pointer rounded-control px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-focus-ring '
            + (days === option ? 'bg-primary-600 text-white' : 'text-foreground-secondary hover:bg-surface-subtle')
          }
        >
          {periodLabel(option)}
        </button>
      ))}
    </div>
  )
}

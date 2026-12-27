import { useNow } from '../../hooks/useNow'
import { duePreset, toInputValue } from '../../utils/dates'
import { Field, inputClass } from '../common/Field'

const PRESETS = [
  { label: 'Today', days: 0 },
  { label: 'Tomorrow', days: 1 },
  { label: 'In a week', days: 7 },
]

interface DueInputProps {
  value: string
  onChange: (value: string) => void
}

export function DueInput({ value, onChange }: DueInputProps) {
  const now = useNow()
  return (
    <div>
      <Field label="Due date (optional)" hint="Shown in your local time.">
        {(field) => (
          <input
            {...field}
            type="datetime-local"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className={inputClass}
          />
        )}
      </Field>
      <div className="mt-2 flex flex-wrap gap-2">
        {PRESETS.map(({ label, days }) => (
          <button
            key={label}
            type="button"
            onClick={() => onChange(toInputValue(duePreset(days, now)))}
            className="min-h-9 rounded-md bg-blue-soft px-3 text-sm font-medium text-blue-strong hover:bg-line"
          >
            {label}
          </button>
        ))}
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="min-h-9 rounded-md px-3 text-sm font-medium text-muted hover:text-ink"
          >
            Clear date
          </button>
        )}
      </div>
    </div>
  )
}

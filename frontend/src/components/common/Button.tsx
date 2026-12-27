import { LoaderCircle, type LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'

const VARIANTS = {
  primary: 'bg-blue text-white hover:bg-blue-strong',
  secondary: 'border border-line bg-panel text-ink hover:border-field',
  ghost: 'text-muted hover:bg-blue-soft hover:text-ink',
  danger: 'bg-high text-white hover:bg-[#a81a3b]',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS
  icon?: LucideIcon
  busy?: boolean
}

export function Button({
  variant = 'primary',
  icon: Icon,
  busy = false,
  type = 'button',
  className = '',
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold whitespace-nowrap transition-colors active:translate-y-px disabled:opacity-55 ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {busy ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
      ) : (
        Icon && <Icon className="size-4" aria-hidden />
      )}
      {children}
    </button>
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon
  label: string
  danger?: boolean
}

export function IconButton({ icon: Icon, label, danger, className = '', ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid size-11 shrink-0 place-items-center rounded-lg text-muted transition-colors disabled:opacity-40 lg:size-9 ${
        danger ? 'hover:bg-high-soft hover:text-high' : 'hover:bg-blue-soft hover:text-blue-strong'
      } ${className}`}
      {...rest}
    >
      <Icon className="size-[18px]" aria-hidden />
    </button>
  )
}

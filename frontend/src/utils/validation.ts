export const LIST_NAME_MAX = 100
export const DESCRIPTION_MAX = 500
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128

export function validateEmail(value: string): string | undefined {
  const email = value.trim()
  if (!email) return 'Enter your email address.'
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Enter an email address like name@example.com.'
  }
}

export function validateNewPassword(value: string): string | undefined {
  if (value.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`
  if (value.length > PASSWORD_MAX) return `Use ${PASSWORD_MAX} characters or fewer.`
}

export function validateText(value: string, label: string, max: number): string | undefined {
  const text = value.trim()
  if (!text) return `${label} can’t be empty.`
  if (text.length > max) return `Keep it to ${max} characters or fewer.`
}

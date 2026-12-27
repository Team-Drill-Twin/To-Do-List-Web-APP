import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { Button } from '../../components/common/Button'
import { Field, inputClass } from '../../components/common/Field'
import { FormError } from '../../components/common/FormError'
import { PasswordInput } from '../../components/common/PasswordInput'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { useAuth } from '../../context/AuthContext'
import { PASSWORD_MIN, validateEmail, validateNewPassword } from '../../utils/validation'

export function RegisterPage() {
  const { signup } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const attempt = useMutation({ mutationFn: signup })

  const emailError = validateEmail(email)
  const passwordError = validateNewPassword(password)
  const confirmationError = confirmation === password ? undefined : 'The passwords don’t match.'

  function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (!emailError && !passwordError && !confirmationError) {
      attempt.mutate({ email: email.trim(), password })
    }
  }

  return (
    <AuthLayout
      title="Create an account"
      intro="All you need is an email and a password."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            state={location.state}
            className="font-semibold text-blue-strong underline underline-offset-4"
          >
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="mt-8 space-y-5">
        <FormError error={attempt.error} />
        <Field label="Email" error={submitted ? emailError : undefined}>
          {(field) => (
            <input
              {...field}
              type="email"
              autoComplete="username"
              autoFocus
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
            />
          )}
        </Field>
        <Field
          label="Password"
          hint={`At least ${PASSWORD_MIN} characters.`}
          error={submitted ? passwordError : undefined}
        >
          {(field) => (
            <PasswordInput
              {...field}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
        </Field>
        <Field label="Confirm password" error={submitted ? confirmationError : undefined}>
          {(field) => (
            <PasswordInput
              {...field}
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
            />
          )}
        </Field>
        <Button type="submit" busy={attempt.isPending} className="w-full">
          Create account
        </Button>
      </form>
    </AuthLayout>
  )
}

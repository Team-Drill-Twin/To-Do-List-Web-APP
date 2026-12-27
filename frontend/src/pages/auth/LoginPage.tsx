import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { Button } from '../../components/common/Button'
import { Field, inputClass } from '../../components/common/Field'
import { FormError } from '../../components/common/FormError'
import { PasswordInput } from '../../components/common/PasswordInput'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { useAuth } from '../../context/AuthContext'
import { statusOf } from '../../services/api'
import { validateEmail } from '../../utils/validation'

export function LoginPage() {
  const { login, endedBy } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const attempt = useMutation({ mutationFn: login })

  const emailError = validateEmail(email)
  const passwordError = password ? undefined : 'Enter your password.'

  function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (!emailError && !passwordError) attempt.mutate({ email: email.trim(), password })
  }

  const failure =
    statusOf(attempt.error) === 401
      ? 'That email and password don’t match an account.'
      : attempt.error

  return (
    <AuthLayout
      title="Log in"
      intro="Your lists are where you left them."
      footer={
        <>
          New here?{' '}
          <Link
            to="/register"
            state={location.state}
            className="font-semibold text-blue-strong underline underline-offset-4"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="mt-8 space-y-5">
        {endedBy === 'expiry' && !attempt.error && (
          <p role="status" className="rounded-lg bg-blue-soft px-3 py-2.5 text-sm">
            Your session ended. Log in to carry on.
          </p>
        )}
        <FormError error={failure} />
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
        <Field label="Password" error={submitted ? passwordError : undefined}>
          {(field) => (
            <PasswordInput
              {...field}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
        </Field>
        <Button type="submit" busy={attempt.isPending} className="w-full">
          Log in
        </Button>
      </form>
    </AuthLayout>
  )
}

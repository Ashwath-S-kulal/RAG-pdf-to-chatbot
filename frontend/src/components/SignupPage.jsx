import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { clearSignupError, signupUser } from '../store/authSlice.js'
import AppHeader from './AppHeader.jsx'
import AppLogo from './AppLogo.jsx'
import Spinner from './Spinner.jsx'
import {
  actionPrimary,
  fieldError,
  fieldInput,
  fieldLabel,
  loadingInline,
  statusAlert,
  statusError,
  surfaceCard,
  textMuted,
} from './uiClasses.js'

function getPasswordStrength(value) {
  if (!value) {
    return {
      score: 0,
      label: '',
      color: 'bg-zinc-200 dark:bg-zinc-700',
      textColor: 'text-zinc-500 dark:text-zinc-400',
    }
  }

  let score = 0
  if (value.length >= 6) score += 1
  if (value.length >= 10) score += 1
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1
  if (/\d/.test(value) || /[^A-Za-z0-9]/.test(value)) score += 1

  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong']
  return {
    score,
    label: labels[score],
    color: 'bg-zinc-900 dark:bg-zinc-50',
    textColor: 'text-zinc-500 dark:text-zinc-400',
  }
}

function SignupPage({ onSwitchToLogin }) {
  const dispatch = useDispatch()
  const { signupStatus, signupError } = useSelector((state) => state.auth)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [createdUser, setCreatedUser] = useState(null)
  const isSubmitting = signupStatus === 'loading'
  const strength = getPasswordStrength(password)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    const trimmedName = fullName.trim()
    const trimmedEmail = email.trim()

    if (trimmedName.length < 2) {
      nextErrors.fullName = 'Name must be at least 2 characters.'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.'
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Confirm your password.'
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    const action = await dispatch(
      signupUser({
        full_name: trimmedName,
        email: trimmedEmail,
        password,
      }),
    )
    if (signupUser.fulfilled.match(action)) {
      setCreatedUser({
        fullName: action.payload.full_name,
        email: action.payload.email,
      })
    }
  }

  const clearError = (field) => {
    setErrors((previous) => ({ ...previous, [field]: undefined }))
    if (signupError) {
      dispatch(clearSignupError())
    }
  }

  return (
    <div className="block min-h-screen bg-zinc-50 text-[13px] text-zinc-900 md:grid md:grid-cols-[0.9fr_1.1fr] dark:bg-zinc-950 dark:text-zinc-50">
      <aside className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-zinc-100 px-6 py-7 text-zinc-900 md:flex lg:px-14 dark:bg-zinc-800 dark:text-zinc-50">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 bottom-[13%] h-96 w-96 rounded-full border border-zinc-900/10 dark:border-white/10"
        >
          <div className="absolute -inset-8 rounded-full border border-zinc-900/5 dark:border-white/5" />
          <div className="absolute -inset-16 rounded-full border border-zinc-900/[0.03] dark:border-white/[0.03]" />
        </div>
        <AppLogo />
        <div className="relative z-10 my-auto max-w-lg py-16">
          <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-800 dark:text-zinc-50">A fresh space for your ideas</div>
          <h1 className="mt-4 mb-3 text-3xl font-bold leading-tight tracking-tight lg:text-5xl">
            Turn the pile
            <br />
            into perspective.
          </h1>
          <p className="max-w-sm text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            Give your documents a place to live and your questions somewhere
            useful to go.
          </p>
          <div className="mt-5 grid gap-2.5">
            <div className="flex items-center gap-2 text-[11px] text-zinc-700 dark:text-zinc-200">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-4 w-4 text-zinc-800 dark:text-zinc-50">
                <path d="M5 3.5h7l4 4v9H5v-13Z" />
                <path d="M12 3.5v4h4" />
              </svg>
              One home for your reference files
            </div>
            <div className="flex items-center gap-2 text-[11px] text-zinc-700 dark:text-zinc-200">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-4 w-4 text-zinc-800 dark:text-zinc-50">
                <path d="M3 10h14m-7-7v14" />
                <circle cx="10" cy="10" r="8" />
              </svg>
              Answers with useful citations
            </div>
          </div>
        </div>
        <div className="relative z-10 text-[10px] text-zinc-500 dark:text-zinc-400">RAGFlow AI · Make what you know useful</div>
      </aside>

      <main className="flex min-h-screen flex-col p-4 sm:p-5 md:px-10 md:py-5 lg:px-14">

        <div className="mx-auto my-auto w-full max-w-sm py-6 md:py-8">
          <div className="mb-3.5 inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-100 px-2 py-1 text-[9px] font-semibold text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-3.5 w-3.5 text-zinc-800 dark:text-zinc-50">
              <path d="M10 2.5 3.5 5v4.7c0 3.7 2.6 6.4 6.5 7.8 3.9-1.4 6.5-4.1 6.5-7.8V5L10 2.5Z" />
              <path d="m7.2 10 1.8 1.8 3.8-4" />
            </svg>
            Private by design
          </div>

          <section className={`${surfaceCard} p-5 sm:p-7`}>
            {createdUser ? (
              <div className="text-center">
                <div className="mx-auto mb-5 grid h-8.5 w-8.5 place-items-center rounded-lg border border-zinc-200 bg-zinc-100 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50">
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-4 w-4">
                    <path d="m4.5 10 3.2 3.2 7.8-7.7" />
                  </svg>
                </div>
                <h1 className="m-0 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">You're on your way</h1>
                <p className="mt-1.5 mb-4 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                  Your account for <strong>{createdUser.email}</strong> is
                  ready. Sign in to open your workspace.
                </p>
                <button
                  type="button"
                  onClick={() => onSwitchToLogin(createdUser.email)}
                  className={`${actionPrimary} w-full`}
                >
                  Continue to sign in
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            ) : (
              <>
                <h1 className="m-0 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Create your account</h1>
                <p className="mt-1.5 mb-4 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                  Start building a workspace around what you know.
                </p>

                {signupError && (
                  <div
                    role="alert"
                    className={`${statusAlert} ${statusError} mb-5`}
                  >
                    {signupError}
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="grid gap-3">
                  <div>
                    <label htmlFor="full-name" className={fieldLabel}>
                      Full name
                    </label>
                    <input
                      id="full-name"
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      placeholder="Alex Morgan"
                      value={fullName}
                      onChange={(event) => {
                        setFullName(event.target.value)
                        clearError('fullName')
                      }}
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={
                        errors.fullName ? 'full-name-error' : undefined
                      }
                      className={`${fieldInput} px-3.5 ${
                        errors.fullName ? 'border-red-500' : ''
                      }`}
                    />
                    {errors.fullName && (
                      <p id="full-name-error" className={fieldError}>
                        {errors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="signup-email" className={fieldLabel}>
                      Email address
                    </label>
                    <input
                      id="signup-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value)
                        clearError('email')
                      }}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={
                        errors.email ? 'signup-email-error' : undefined
                      }
                      className={`${fieldInput} px-3.5 ${
                        errors.email ? 'border-red-500' : ''
                      }`}
                    />
                    {errors.email && (
                      <p id="signup-email-error" className={fieldError}>
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="signup-password" className={fieldLabel}>
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="signup-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="At least 6 characters"
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value)
                          clearError('password')
                        }}
                        aria-invalid={Boolean(errors.password)}
                        aria-describedby={
                          errors.password
                            ? 'signup-password-error'
                            : undefined
                        }
                        className={`${fieldInput} px-3.5 pr-16 ${
                          errors.password ? 'border-red-500' : ''
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((visible) => !visible)}
                        className="absolute inset-y-0 right-3 text-[10px] font-semibold text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
                      >
                        {showPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    {password && (
                      <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-2">
                        <div className="grid grid-cols-4 gap-1">
                          {[1, 2, 3, 4].map((level) => (
                            <span
                              key={level}
                              className={`h-1 rounded-full ${
                                level <= strength.score
                                  ? strength.color
                                  : 'bg-zinc-200 dark:bg-zinc-700'
                              }`}
                            />
                          ))}
                        </div>
                        <span className={`text-[10px] font-semibold ${strength.textColor}`}>
                          {strength.label}
                        </span>
                      </div>
                    )}
                    {errors.password && (
                      <p id="signup-password-error" className={fieldError}>
                        {errors.password}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="confirm-password" className={fieldLabel}>
                      Confirm password
                    </label>
                    <div className="relative">
                      <input
                        id="confirm-password"
                        name="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Repeat your password"
                        value={confirmPassword}
                        onChange={(event) => {
                          setConfirmPassword(event.target.value)
                          clearError('confirmPassword')
                        }}
                        aria-invalid={Boolean(errors.confirmPassword)}
                        aria-describedby={
                          errors.confirmPassword
                            ? 'confirm-password-error'
                            : undefined
                        }
                        className={`${fieldInput} px-3.5 pr-16 ${
                          errors.confirmPassword ? 'border-red-500' : ''
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword((visible) => !visible)
                        }
                        className="absolute inset-y-0 right-3 text-[10px] font-semibold text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
                      >
                        {showConfirmPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <p id="confirm-password-error" className={fieldError}>
                        {errors.confirmPassword}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`${actionPrimary} mt-1 w-full`}
                  >
                    {isSubmitting ? (
                      <span className={loadingInline}>
                        <Spinner />
                        Creating account...
                      </span>
                    ) : (
                      <>
                        Create account
                        <span aria-hidden="true">→</span>
                      </>
                    )}
                  </button>
                </form>

                <p className={`mt-4 text-center text-[11px] ${textMuted}`}>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => onSwitchToLogin()}
                    className="border-0 bg-transparent p-0 font-bold text-zinc-800 hover:underline dark:text-zinc-50"
                  >
                    Sign in
                  </button>
                </p>
              </>
            )}
          </section>
          <p className={`mt-5 text-center text-[10px] ${textMuted}`}>
            Your account and chat history are private to you.
          </p>
        </div>
      </main>
    </div>
  )
}

export default SignupPage

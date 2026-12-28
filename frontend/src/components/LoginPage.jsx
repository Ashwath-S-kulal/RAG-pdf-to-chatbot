import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { clearLoginError, clearSignupEmail, loginUser } from '../store/authSlice.js'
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
  statusSuccess,
  surfaceCard,
  textMuted,
} from './uiClasses.js'

function LoginPage({
  onSwitchToSignup,
  initialEmail = '',
  sessionError = null,
  signupMessage = '',
}) {
  const dispatch = useDispatch()
  const { loginStatus, loginError } = useSelector((state) => state.auth)
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [statusMessage, setStatusMessage] = useState(
    signupMessage
      ? { type: 'success', text: signupMessage }
      : sessionError
        ? { type: 'error', text: sessionError }
        : null,
  )
  const isSubmitting = loginStatus === 'loading'

  const handleSubmit = (event) => {
    event.preventDefault()
    setStatusMessage(null)
    dispatch(clearLoginError())

    const nextErrors = {}
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      nextErrors.email = 'Enter your email address.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (!password) {
      nextErrors.password = 'Enter your password.'
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.'
    }
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length === 0) {
      dispatch(loginUser({ email: trimmedEmail, password }))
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
          <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-800 dark:text-zinc-50">Your knowledge, in context</div>
          <h1 className="mt-4 mb-3 text-3xl font-bold leading-tight tracking-tight lg:text-5xl">
            Pick up where
            <br />
            your thinking left off.
          </h1>
          <p className="max-w-sm text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            Your files, conversations, and useful answers all stay together in
            one private workspace.
          </p>
          <div className="mt-5 grid gap-2.5">
            <div className="flex items-center gap-2 text-[11px] text-zinc-700 dark:text-zinc-200">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-4 w-4 text-zinc-800 dark:text-zinc-50">
                <path d="m4.5 10 3.2 3.2 7.8-7.7" />
                <circle cx="10" cy="10" r="8" />
              </svg>
              Private to your account
            </div>
            <div className="flex items-center gap-2 text-[11px] text-zinc-700 dark:text-zinc-200">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-4 w-4 text-zinc-800 dark:text-zinc-50">
                <path d="M5 3.5h7l4 4v9H5v-13Z" />
                <path d="M12 3.5v4h4" />
              </svg>
              Answers grounded in your own documents
            </div>
          </div>
        </div>
        <div className="relative z-10 text-[10px] text-zinc-500 dark:text-zinc-400">RAGFlow AI · A more thoughtful way to work</div>
      </aside>

      <main className="flex min-h-screen flex-col p-4 sm:p-5 md:px-10 md:py-5 lg:px-14">
        <div className="mx-auto my-auto w-full max-w-sm py-6 md:py-8">
          <div className="mb-3.5 inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-100 px-2 py-1 text-[9px] font-semibold text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-3.5 w-3.5 text-zinc-800 dark:text-zinc-50">
              <path d="M10 2.5 3.5 5v4.7c0 3.7 2.6 6.4 6.5 7.8 3.9-1.4 6.5-4.1 6.5-7.8V5L10 2.5Z" />
              <path d="m7.2 10 1.8 1.8 3.8-4" />
            </svg>
            Secure sign in
          </div>
          <section className={`${surfaceCard} p-5 sm:p-7`}>
            <h1 className="m-0 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Welcome back</h1>
            <p className="mt-1.5 mb-4 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
              Sign in to return to your documents and saved conversations.
            </p>

            {(loginError || statusMessage) && (
              <div
                role={
                  loginError || statusMessage?.type === 'error'
                    ? 'alert'
                    : 'status'
                }
                className={`${statusAlert} mb-5 ${
                  loginError || statusMessage?.type === 'error'
                    ? statusError
                    : statusSuccess
                }`}
              >
                {loginError || statusMessage?.text}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="grid gap-3">
              <div>
                <label htmlFor="email" className={fieldLabel}>
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    dispatch(clearLoginError())
                    setErrors((previous) => ({
                      ...previous,
                      email: undefined,
                    }))
                  }}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  className={`${fieldInput} px-3.5 ${
                    errors.email ? 'border-red-500' : ''
                  }`}
                />
                {errors.email && (
                  <p id="email-error" className={fieldError}>
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="password" className={`${fieldLabel} mb-0`}>
                    Password
                  </label>
                  <span className={`text-[10px] ${textMuted}`}>
                    Minimum 6 characters
                  </span>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Your password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      dispatch(clearLoginError())
                      setErrors((previous) => ({
                        ...previous,
                        password: undefined,
                      }))
                    }}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={
                      errors.password ? 'password-error' : undefined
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
                {errors.password && (
                  <p id="password-error" className={fieldError}>
                    {errors.password}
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
                    Signing in...
                  </span>
                ) : (
                  <>
                    Sign in to RAGFlow AI
                    <span aria-hidden="true">→</span>
                  </>
                )}
              </button>
            </form>

            <p className={`mt-4 text-center text-[11px] ${textMuted}`}>
              New to RAGFlow AI?{' '}
              <button
                type="button"
                onClick={() => {
                  dispatch(clearSignupEmail())
                  onSwitchToSignup()
                }}
                className="border-0 bg-transparent p-0 font-bold text-zinc-800 hover:underline dark:text-zinc-50"
              >
                Create an account
              </button>
            </p>
          </section>
          <p className={`mt-5 text-center text-[10px] ${textMuted}`}>
            By continuing, you agree to keep your account credentials secure.
          </p>
        </div>
      </main>
    </div>
  )
}

export default LoginPage

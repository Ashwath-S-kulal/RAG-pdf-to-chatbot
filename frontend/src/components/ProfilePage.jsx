import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { uploadProfilePictureRequest } from '../services/authApi.js'
import AppHeader from './AppHeader.jsx'
import {
  clearProfileError,
  setUser,
  updateProfile,
} from '../store/authSlice.js'
import Spinner from './Spinner.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import {
  actionPrimary,
  actionSecondary,
  eyebrow,
  fieldError,
  fieldInput,
  fieldLabel,
  loadingInline,
  pageSubtitle,
  pageTitle,
  statusAlert,
  statusError,
  statusSuccess,
  surfaceCard,
  surfaceInset,
  textMuted,
} from './uiClasses.js'

const MAX_PROFILE_PICTURE_SIZE = 4 * 1024 * 1024
const PROFILE_PICTURE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

function ProfilePage({
  user,
  onBackToHome,
  onSignOut,
  logoutStatus,
  logoutError,
  theme,
  onToggleTheme,
}) {
  const dispatch = useDispatch()
  const { profileStatus, profileError } = useSelector((state) => state.auth)
  const [isEditing, setIsEditing] = useState(false)
  const [fullName, setFullName] = useState(user.full_name)
  const [email, setEmail] = useState(user.email)
  const [fieldErrors, setFieldErrors] = useState({})
  const [successMessage, setSuccessMessage] = useState('')
  const [pictureError, setPictureError] = useState('')
  const [isUploadingPicture, setIsUploadingPicture] = useState(false)
  const isSaving = profileStatus === 'loading'
  const initials = user.full_name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  const handlePictureChange = async (event) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return

    if (!PROFILE_PICTURE_TYPES.includes(file.type)) {
      setPictureError('Choose a JPEG, PNG, or WebP image.')
      return
    }
    if (file.size > MAX_PROFILE_PICTURE_SIZE) {
      setPictureError('The image must be 4 MB or smaller.')
      return
    }

    setPictureError('')
    setSuccessMessage('')
    setIsUploadingPicture(true)
    try {
      const updatedUser = await uploadProfilePictureRequest(file)
      dispatch(setUser(updatedUser))
      setSuccessMessage('Your profile picture was updated.')
    } catch (error) {
      setPictureError(
        error instanceof Error
          ? error.message
          : 'The profile picture could not be uploaded.',
      )
    } finally {
      setIsUploadingPicture(false)
    }
  }

  const validate = () => {
    const nextErrors = {}
    const trimmedName = fullName.trim()
    const trimmedEmail = email.trim()

    if (trimmedName.length < 2) {
      nextErrors.fullName = 'Name must be at least 2 characters.'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.'
    }
    return nextErrors
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = validate()
    setFieldErrors(nextErrors)
    setSuccessMessage('')
    if (Object.keys(nextErrors).length > 0) return

    const action = await dispatch(
      updateProfile({
        full_name: fullName.trim(),
        email: email.trim(),
      }),
    )
    if (updateProfile.fulfilled.match(action)) {
      setIsEditing(false)
      setSuccessMessage('Your profile was updated.')
    }
  }

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((previous) => ({ ...previous, [field]: undefined }))
    }
    if (profileError) {
      dispatch(clearProfileError())
    }
    setSuccessMessage('')
  }

  const startEditing = () => {
    setFullName(user.full_name)
    setEmail(user.email)
    setFieldErrors({})
    setSuccessMessage('')
    dispatch(clearProfileError())
    setIsEditing(true)
  }

  const cancelEditing = () => {
    setFullName(user.full_name)
    setEmail(user.email)
    setFieldErrors({})
    dispatch(clearProfileError())
    setIsEditing(false)
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-[13px] text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <AppHeader />

      <main className="mx-auto w-[calc(100%-24px)] max-w-7xl pt-4 pb-6 sm:w-[calc(100%-32px)] sm:pt-14 sm:pb-8">
        <div className="mb-4 flex items-start justify-between gap-3 sm:items-end">
          <div>
            <p className={eyebrow}>Account settings</p>
            <h1 className={`${pageTitle} mt-1`}>Your profile</h1>
            <p className={`${pageSubtitle} mt-1`}>
              Manage the details connected to your private workspace.
            </p>
          </div>
        </div>

        <div className="mb-3 grid gap-1.5">
          {logoutError && (
            <p className={`${statusAlert} ${statusError}`} role="alert">
              {logoutError}
            </p>
          )}
          {profileError && (
            <p className={`${statusAlert} ${statusError}`} role="alert">
              {profileError}
            </p>
          )}
          {pictureError && (
            <p className={`${statusAlert} ${statusError}`} role="alert">
              {pictureError}
            </p>
          )}
          {successMessage && (
            <p className={`${statusAlert} ${statusSuccess}`} role="status">
              {successMessage}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-[0.7fr_1.3fr] ">
          <section className={`${surfaceCard} p-4.5`}>
            <div className={eyebrow}>Your account</div>
            <div className="mt-4 flex items-center gap-4">
              <div className="grid h-15 w-15 shrink-0 place-items-center overflow-hidden rounded-full border border-zinc-200 bg-zinc-100 text-lg font-bold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50">
                {user.profile_picture_url ? (
                  <img
                    src={user.profile_picture_url}
                    alt={`${user.full_name} profile`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <div className="min-w-0">
                <h2 className="break-words text-[13px] font-semibold text-zinc-900 dark:text-zinc-50">
                  {user.full_name}
                </h2>
                <p className={`mt-1 break-all text-xs ${textMuted}`}>{user.email}</p>
              </div>
            </div>
            <div className="mt-4">
              <label className={`${actionSecondary} w-full cursor-pointer`}>
                {isUploadingPicture ? (
                  <span className={loadingInline}>
                    <Spinner className="h-3 w-3 border-[1.5px]" />
                    Uploading photo...
                  </span>
                ) : user.profile_picture_url ? (
                  'Change profile photo'
                ) : (
                  'Add a profile photo'
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePictureChange}
                  disabled={isUploadingPicture}
                  className="sr-only"
                />
              </label>
              <p className={`mt-2 text-center text-[10px] ${textMuted}`}>
                JPG, PNG, or WebP · Up to 4 MB
              </p>
            </div>

            <div className={`${surfaceInset} mt-5 flex items-start gap-3 p-3`}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-zinc-200 bg-zinc-100 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-50">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-4 w-4">
                  <path d="M10 2.5 3.5 5v4.7c0 3.7 2.6 6.4 6.5 7.8 3.9-1.4 6.5-4.1 6.5-7.8V5L10 2.5Z" />
                  <path d="m7.2 10 1.8 1.8 3.8-4" />
                </svg>
              </span>
              <div>
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-50">
                  Your space is private
                </p>
                <p className={`mt-1 text-[10px] leading-5 ${textMuted}`}>
                  Your account and saved conversations belong to you.
                </p>
              </div>
            </div>
            <div className="mt-4 grid gap-2.5 border-t border-zinc-200 pt-3.5 dark:border-zinc-700">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-50">
                    Appearance
                  </p>
                  <p className={`mt-1 text-[10px] ${textMuted}`}>
                    Choose light or dark mode.
                  </p>
                </div>
                <ThemeToggle theme={theme} onToggle={onToggleTheme} />
              </div>
              <button
                type="button"
                onClick={onSignOut}
                disabled={logoutStatus === 'loading'}
                className="inline-flex min-h-8.5 w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold leading-none text-red-800 transition hover:opacity-90 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
              >
                {logoutStatus === 'loading' ? (
                  <span className={loadingInline}>
                    <Spinner className="h-3 w-3 border-[1.5px]" />
                    Signing out...
                  </span>
                ) : (
                  'Sign out'
                )}
              </button>
            </div>
          </section>

          <section className={`${surfaceCard} p-4.5`}>
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-3 dark:border-zinc-700">
              <div>
                <div className={eyebrow}>Personal information</div>
                <h2 className="mt-2 text-[15px] font-semibold text-zinc-900 dark:text-zinc-50">
                  Account details
                </h2>
                <p className={`mt-1 text-xs ${textMuted}`}>
                  {isEditing
                    ? 'Keep your name and email up to date.'
                    : 'The details used for your account.'}
                </p>
              </div>
              {!isEditing && (
                <button
                  type="button"
                  onClick={startEditing}
                  className={actionSecondary}
                >
                  Edit details
                </button>
              )}
            </div>

            {isEditing ? (
              <form onSubmit={handleSubmit} noValidate className="grid gap-3 pt-6">
                <div>
                  <label htmlFor="profile-name" className={fieldLabel}>
                    Full name
                  </label>
                  <input
                    id="profile-name"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    maxLength={100}
                    value={fullName}
                    onChange={(event) => {
                      setFullName(event.target.value)
                      clearFieldError('fullName')
                    }}
                    aria-invalid={Boolean(fieldErrors.fullName)}
                    aria-describedby={
                      fieldErrors.fullName ? 'profile-name-error' : undefined
                    }
                    className={`${fieldInput} px-3.5 ${
                      fieldErrors.fullName ? 'border-red-500' : ''
                    }`}
                  />
                  {fieldErrors.fullName && (
                    <p id="profile-name-error" className={fieldError}>
                      {fieldErrors.fullName}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="profile-email" className={fieldLabel}>
                    Email address
                  </label>
                  <input
                    id="profile-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value)
                      clearFieldError('email')
                    }}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={
                      fieldErrors.email ? 'profile-email-error' : undefined
                    }
                    className={`${fieldInput} px-3.5 ${
                      fieldErrors.email ? 'border-red-500' : ''
                    }`}
                  />
                  {fieldErrors.email && (
                    <p id="profile-email-error" className={fieldError}>
                      {fieldErrors.email}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className={actionPrimary}
                  >
                    {isSaving ? (
                      <span className={loadingInline}>
                        <Spinner className="h-3 w-3 border-[1.5px]" />
                        Saving...
                      </span>
                    ) : (
                      'Save changes'
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={cancelEditing}
                    disabled={isSaving}
                    className={actionSecondary}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <dl className="mt-2">
                <div className="border-b border-zinc-200 py-3 last:border-0 dark:border-zinc-800">
                  <dt className={`text-[10px] font-semibold ${textMuted}`}>Full name</dt>
                  <dd className="mt-1 text-xs font-semibold text-zinc-900 dark:text-zinc-50">{user.full_name}</dd>
                </div>
                <div className="border-b border-zinc-200 py-3 last:border-0 dark:border-zinc-700">
                  <dt className={`text-[10px] font-semibold ${textMuted}`}>Email address</dt>
                  <dd className="mt-1 break-all text-xs font-semibold text-zinc-900 dark:text-zinc-50">{user.email}</dd>
                </div>
              </dl>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}

export default ProfilePage

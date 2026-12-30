import { useDispatch, useSelector } from 'react-redux'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AppLogo from './AppLogo.jsx'
import { clearSignupEmail } from '../store/authSlice.js'

function ProfileLink({ user, className }) {
  const initials = user.full_name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  return (
    <Link
      to="/profile"
      className={className}
      aria-label="Open profile"
      title="Profile"
    >
      {user.profile_picture_url ? (
        <img src={user.profile_picture_url} alt="" className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </Link>
  )
}

function AppHeader() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const user = useSelector((state) => state.auth.user)
  const isHome = pathname === '/'
  const isWorkspace = pathname === '/chat'
  const isAuth = pathname === '/login' || pathname === '/signup'
  const showWorkspaceHeader = !isAuth
  const pageLabel =
    pathname === '/'
      ? 'Home'
      : pathname === '/chat'
        ? 'Chat'
        : pathname === '/profile'
          ? 'Profile'
          : ''
  const headerClass = isAuth
    ? 'static border-0 bg-transparent'
    : 'sticky top-0 z-20 border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950'
  const innerClass = showWorkspaceHeader
    ? `mx-auto flex min-h-12 w-full items-center gap-2 px-2.5 sm:min-h-14 sm:gap-4 sm:px-4 ${
        isWorkspace ? '' : 'max-w-7xl'
      }`
    : 'mx-0 flex min-h-10 w-full items-center justify-between gap-4'

  return (
    <header className={headerClass}>
      <div className={innerClass}>
        <div className="flex min-w-0 items-center gap-3.5">
          <AppLogo />
          {showWorkspaceHeader && (
            <span className="hidden items-center gap-1.5 text-[10px] text-zinc-500 min-[380px]:flex sm:gap-2 sm:text-[11px] dark:text-zinc-400">
              <span className="text-zinc-400 dark:text-zinc-500" aria-hidden="true">
                /
              </span>
              {pageLabel}
            </span>
          )}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {isHome && !user && (
            <>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="hidden min-h-9 items-center justify-center gap-2 rounded-lg border border-transparent bg-transparent px-3 text-xs font-semibold leading-none text-zinc-700 transition-colors hover:bg-zinc-100 sm:inline-flex dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  dispatch(clearSignupEmail())
                  navigate('/signup')
                }}
                className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-800 px-3 text-xs font-semibold leading-none text-zinc-50 transition-colors hover:border-zinc-950 hover:bg-zinc-950 dark:border-zinc-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:border-zinc-200 dark:hover:bg-zinc-200"
              >
                Get started
              </button>
            </>
          )}
          {user && pathname !== '/chat' && (
            <>
              <button
                type="button"
                onClick={() => navigate('/chat')}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full bg-zinc-900 px-3.5 text-[11px] font-medium text-zinc-50 shadow-xs transition hover:bg-zinc-700 active:scale-[0.98] dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                >
                  <path d="M5 15.5 3.5 18l3.7-1.1H14a2.5 2.5 0 0 0 2.5-2.5V6A2.5 2.5 0 0 0 14 3.5H6A2.5 2.5 0 0 0 3.5 6v7a2.5 2.5 0 0 0 1.5 2.5Z" />
                </svg>
                Workspace
              </button>
              <span
                className="mx-1 hidden h-4 w-px bg-zinc-200 sm:block dark:bg-zinc-700"
                aria-hidden="true"
              />
            </>
          )}
          {showWorkspaceHeader && user && (
            <span className="hidden max-w-44 truncate text-[11px] text-zinc-500 sm:inline dark:text-zinc-400">
              {user.full_name}
            </span>
          )}
          {showWorkspaceHeader && user && (
            <ProfileLink
              user={user}
              className="grid h-8.5 w-8.5 shrink-0 place-items-center overflow-hidden rounded-full border border-zinc-200 bg-zinc-100 text-[11px] font-semibold text-zinc-900 no-underline hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50 dark:hover:border-zinc-600"
            />
          )}
        </div>
      </div>
    </header>
  )
}

export default AppHeader

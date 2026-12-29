import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import Chatbot from './components/Chatbot.jsx'
import HomePage from './components/HomePage.jsx'
import LoginPage from './components/LoginPage.jsx'
import ProfilePage from './components/ProfilePage.jsx'
import SignupPage from './components/SignupPage.jsx'
import Spinner from './components/Spinner.jsx'
import { loadingInline } from './components/uiClasses.js'
import {
  clearSignupEmail,
  logoutUser,
  restoreSession,
} from './store/authSlice.js'


function App() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const [theme, setTheme] = useState(() =>
    localStorage.getItem('sift-theme') === 'dark' ? 'dark' : 'light',
  )
  const {
    signupEmail,
    user,
    sessionStatus,
    sessionError,
    logoutStatus,
    logoutError,
  } = useSelector((state) => state.auth)

  useEffect(() => {
    dispatch(restoreSession())
  }, [dispatch])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('sift-theme', theme)
  }, [theme])

  const handleSignOut = () => {
    dispatch(logoutUser())
    navigate('/', { replace: true })
  }

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'))
  }

  return (
    <div key={location.pathname} className="page-transition">
      <Routes location={location}>
      <Route
        path="/"
        element={
          <HomePage
            user={user}
            onOpenChatbot={() => navigate('/chat')}
            onSignIn={() => navigate('/login')}
            onSignUp={() => {
              dispatch(clearSignupEmail())
              navigate('/signup')
            }}
            logoutError={logoutError}
          />
        }
      />
      <Route
        path="/login"
        element={
          user ? (
            <Navigate to="/" replace />
          ) : (
            <LoginPage
              initialEmail={signupEmail}
              sessionError={sessionError}
              signupMessage={
                signupEmail
                  ? 'Account created. Please sign in with your password.'
                  : ''
              }
              onSwitchToSignup={() => {
                dispatch(clearSignupEmail())
                navigate('/signup')
              }}
            />
          )
        }
      />
      <Route
        path="/signup"
        element={
          user ? (
            <Navigate to="/" replace />
          ) : (
            <SignupPage
              onSwitchToLogin={() => navigate('/login')}
            />
          )
        }
      />
      <Route
        path="/profile"
        element={
          sessionStatus === 'idle' || sessionStatus === 'loading' ? (
            <main
              aria-busy="true"
              className="flex min-h-screen items-center justify-center bg-zinc-50 text-sm text-zinc-500 dark:bg-zinc-950 dark:text-zinc-400"
            >
              <span className={loadingInline}>
                <Spinner />
                Checking your session...
              </span>
            </main>
          ) : user ? (
            <ProfilePage
              user={user}
              onBackToHome={() => navigate('/')}
              onSignOut={handleSignOut}
              logoutStatus={logoutStatus}
              logoutError={logoutError}
              theme={theme}
              onToggleTheme={toggleTheme}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/chat"
        element={
          sessionStatus === 'idle' || sessionStatus === 'loading' ? (
            <main
              aria-busy="true"
              className="flex min-h-screen items-center justify-center bg-zinc-50 text-sm text-zinc-500 dark:bg-zinc-950 dark:text-zinc-400"
            >
              <span className={loadingInline}>
                <Spinner />
                Checking your session...
              </span>
            </main>
          ) : user ? (
            <Chatbot
              user={user}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

export default App

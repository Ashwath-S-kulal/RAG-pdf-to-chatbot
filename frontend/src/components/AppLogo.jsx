import { Link } from 'react-router-dom'
import logo from '../assets/logo2.png'

function AppLogo({ className = '' }) {
  return (
    <Link
      to="/"
      className={`inline-flex w-fit shrink-0 items-center no-underline ${className}`.trim()}
      aria-label="RAGFlot home"
    >
      <img
        src={logo}
        alt="RAGFlow"
        className="h-9 w-auto object-contain drop-shadow-md sm:h-10"
      />
    </Link>
  )
}

export default AppLogo

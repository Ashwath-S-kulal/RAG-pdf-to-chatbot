import { Link } from 'react-router-dom'
import logo1 from '../assets/logo1.png'

function AppLogo({ className = '' }) {
  return (
    <Link
      to="/"
      className={`inline-flex w-fit shrink-0 items-center no-underline ${className}`.trim()}
      aria-label="RAGVault home"
    >
      <img
        src={logo1}
        alt="RAGVault"
        className="h-9 w-auto object-contain drop-shadow-md sm:h-10"
      />
    </Link>
  )
}

export default AppLogo

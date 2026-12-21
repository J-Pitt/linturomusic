import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { SignalIcon } from '@heroicons/react/24/outline'

const designs = (import.meta.env.DEV && import.meta.env.VITE_DESIGNS_ORIGIN) || 'https://linturodesigns.com'

const HOME_LINKS = [
  { label: 'Videos', href: '#videos', src: '/videos-wordmark.webp', width: 257 },
  { label: 'Mixes', href: '#mixes', src: '/mixes-wordmark.webp', width: 256 },
  { label: 'About', href: '#about', src: '/about-wordmark.webp', width: 252 },
  { label: 'Book', href: '#contact', src: '/book-wordmark.webp', width: 250 },
]

/**
 * Live and Shop sit top-right as dedicated entries.
 * On non-home routes, hash links go to `/#section`.
 */
export default function SiteNav({ className = '' }) {
  const { pathname } = useLocation()
  const { isAuthenticated } = useAuth()
  const onHome = pathname === '/'

  const hrefFor = (hash) => (onHome ? hash : `/${hash}`)

  return (
    <header className={`relative z-40 px-4 sm:px-6 lg:px-8 py-4 ${className}`}>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 md:flex md:items-center md:justify-between md:gap-4">
          <Link to="/" className="shrink-0 justify-self-start" aria-label="linturo home">
            <img
              src="/linturo-tag.png"
              alt="linturo"
              className="h-28 w-auto object-contain md:h-32"
            />
          </Link>
          <div className="shrink-0 justify-self-end md:order-last inline-flex items-center gap-2 sm:gap-3">
            <Link
              to={isAuthenticated ? '/stats' : '/login'}
              className="inline-flex items-center min-h-11 text-xs uppercase tracking-[0.14em] text-mute hover:text-paper focus-visible:text-paper transition-colors"
            >
              {isAuthenticated ? 'Stats' : 'Login'}
            </Link>
            <a
              href={`${designs}/shop`}
              className="inline-flex min-h-11 items-center justify-center px-1 transition-opacity hover:opacity-80"
            >
              <img src="/shop-wordmark.webp" alt="Shop" width="209" height="150" className="h-10 w-auto sm:h-12" />
            </a>
            <Link
              to="/live"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 border border-hairline text-xs sm:text-sm uppercase tracking-[0.18em] text-paper hover:border-paper transition-colors"
              aria-label="Live stream"
            >
              <SignalIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Live
            </Link>
          </div>
          <nav
            aria-label="Page sections"
            className="col-span-2 grid min-w-0 grid-cols-4 items-center gap-x-2 md:ml-auto md:gap-x-3 lg:gap-x-5"
          >
            {HOME_LINKS.map((link) => (
              <a
                key={link.href}
                href={hrefFor(link.href)}
                className="flex min-h-11 items-center justify-center transition-opacity hover:opacity-80"
              >
                <img
                  src={link.src}
                  alt={link.label}
                  width={link.width}
                  height="150"
                  className="h-10 w-auto object-contain sm:h-12"
                />
              </a>
            ))}
          </nav>
        </div>
    </header>
  )
}

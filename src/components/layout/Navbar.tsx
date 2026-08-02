import { Link, NavLink } from 'react-router-dom'
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react'
import { useState } from 'react'

const links = [
  { to: '/', label: 'Accueil' },
  { to: '/shop', label: 'Lunettes' },
  { to: '/shop?cat=solaires', label: 'Solaires' },
  { to: '/shop?cat=luxe', label: 'Marques' },
  { to: '/shop?sale=1', label: 'Offres', accent: true },
  { to: '/ai-analysis', label: 'À propos' },
]

export function Navbar() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b border-visiony-border bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="text-xl font-extrabold tracking-tight">
          Visiony
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {links.map((link) => (
            <NavLink
              key={link.label}
              to={link.to}
              className={({ isActive }) =>
                [
                  'text-sm font-medium transition-colors',
                  link.accent
                    ? 'text-visiony-red hover:text-red-600'
                    : isActive
                      ? 'text-black'
                      : 'text-neutral-600 hover:text-black',
                ].join(' ')
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            aria-label="Rechercher"
            className="rounded-full p-2 text-neutral-700 hover:bg-neutral-100"
          >
            <Search className="h-5 w-5" />
          </button>
          <Link
            to="/auth"
            aria-label="Compte"
            className="rounded-full p-2 text-neutral-700 hover:bg-neutral-100"
          >
            <User className="h-5 w-5" />
          </Link>
          <Link
            to="/cart"
            aria-label="Panier"
            className="relative rounded-full p-2 text-neutral-700 hover:bg-neutral-100"
          >
            <ShoppingBag className="h-5 w-5" />
            <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-visiony-red text-[10px] font-bold text-white">
              3
            </span>
          </Link>
          <button
            type="button"
            className="rounded-full p-2 text-neutral-700 hover:bg-neutral-100 md:hidden"
            aria-label="Menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <nav className="border-t border-visiony-border px-4 py-3 md:hidden">
          <ul className="flex flex-col gap-1">
            {links.map((link) => (
              <li key={link.label}>
                <NavLink
                  to={link.to}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    [
                      'block rounded-md px-3 py-2.5 text-sm font-medium',
                      link.accent
                        ? 'text-visiony-red'
                        : isActive
                          ? 'bg-neutral-100 text-black'
                          : 'text-neutral-700',
                    ].join(' ')
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  )
}

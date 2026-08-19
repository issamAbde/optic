import { Outlet, useLocation } from 'react-router-dom'
import { Footer } from './Footer'
import { Navbar } from './Navbar'

export function MainLayout() {
  const { pathname } = useLocation()

  // Try-on runs full-bleed without the shop chrome. The results page is the
  // exception: it is a normal catalog page that happens to live under /try-on.
  const immersive =
    pathname.startsWith('/try-on') && pathname !== '/try-on/results'

  return (
    <div className="flex min-h-svh flex-col">
      {!immersive ? <Navbar /> : null}
      <main className="flex-1">
        <Outlet />
      </main>
      {!immersive ? <Footer /> : null}
    </div>
  )
}

import { Outlet, useLocation } from 'react-router-dom'
import { Footer } from './Footer'
import { Navbar } from './Navbar'

export function MainLayout() {
  const { pathname } = useLocation()
  const immersive =
    pathname === '/try-on' || pathname === '/try-on/compare'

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

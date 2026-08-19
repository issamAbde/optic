import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MainLayout } from './components/layout/MainLayout'
import { AccountPage } from './pages/AccountPage'
import { AiAnalysisPage } from './pages/AiAnalysisPage'
import { AiAnalysisResultPage } from './pages/AiAnalysisResultPage'
import { AuthPage } from './pages/AuthPage'
import { CartPage } from './pages/CartPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { HomePage } from './pages/HomePage'
import { OrderTrackingPage } from './pages/OrderTrackingPage'
import { ProductPage } from './pages/ProductPage'
import { ShopPage } from './pages/ShopPage'
import { TryOnComparePage } from './pages/TryOnComparePage'
import { TryOnResultsPage } from './pages/TryOnResultsPage'

// Split into its own chunk: the try-on route will pull in the 3D renderer and
// the face tracking runtime, which should not weigh on visitors who never
// open it.
const TryOnPage = lazy(() =>
  import('./pages/TryOnPage').then((m) => ({ default: m.TryOnPage })),
)

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="min-h-svh bg-black" />}>
        <Routes>
          <Route element={<MainLayout />}>
            <Route index element={<HomePage />} />
            <Route path="shop" element={<ShopPage />} />
            <Route path="product/:id" element={<ProductPage />} />
            <Route path="try-on" element={<TryOnPage />} />
            <Route path="try-on/compare" element={<TryOnComparePage />} />
            <Route path="try-on/results" element={<TryOnResultsPage />} />
            <Route path="try-on/:productId" element={<TryOnPage />} />
            <Route path="ai-analysis" element={<AiAnalysisPage />} />
            <Route path="ai-analysis/result" element={<AiAnalysisResultPage />} />
            <Route path="auth" element={<AuthPage />} />
            <Route path="account" element={<AccountPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="order/:id" element={<OrderTrackingPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

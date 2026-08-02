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
import { TryOnPage } from './pages/TryOnPage'
import { TryOnResultsPage } from './pages/TryOnResultsPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<HomePage />} />
          <Route path="shop" element={<ShopPage />} />
          <Route path="product/:id" element={<ProductPage />} />
          <Route path="try-on" element={<TryOnPage />} />
          <Route path="try-on/compare" element={<TryOnComparePage />} />
          <Route path="try-on/results" element={<TryOnResultsPage />} />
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
    </BrowserRouter>
  )
}

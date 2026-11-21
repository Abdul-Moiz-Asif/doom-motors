import { useState } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import Header from './components/Header'
import CategoryDrawer from './components/CategoryDrawer'
import MobileBottomNav from './components/MobileBottomNav'
import Footer from './components/Footer'
import Icon from './components/Icons'
import HomePage from './pages/HomePage'
import ProductsPage from './pages/ProductsPage'
import ProductDetailPage from './pages/ProductDetailPage'
import PPFPage from './pages/PPFPage'
import StoreLocatorPage from './pages/StoreLocatorPage'
import CartPage from './pages/CartPage'
import CheckoutPage from './pages/CheckoutPage'
import TrackOrderPage from './pages/TrackOrderPage'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import AdminPage from './pages/AdminPage'
import AccountPage from './pages/AccountPage'
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'
import './App.css'

function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [supportOpen, setSupportOpen] = useState(false)
  const isAdminRoute = useLocation().pathname.startsWith('/admin')

  return (
    <div className="app-shell">
      {!isAdminRoute && <Header onMenu={() => setDrawerOpen(true)} />}
      {!isAdminRoute && <CategoryDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/category/:categoryName" element={<ProductsPage />} />
        <Route path="/product/:slug" element={<ProductDetailPage />} />
        <Route path="/ppf" element={<PPFPage />} />
        <Route path="/stores" element={<StoreLocatorPage />} />
        <Route path="/track" element={<TrackOrderPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/account" element={<AccountPage />} />
        </Route>
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminPage />} />
        </Route>
        <Route path="*" element={<main className="page-container empty-state not-found"><span className="eyebrow">404 / WRONG TURN</span><h1>This road ends here.</h1><p>The page you’re looking for has moved or doesn’t exist.</p><Link className="button button-dark" to="/">Back to home</Link></main>} />
      </Routes>
      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <button className={`support-launcher ${supportOpen ? 'support-active' : ''}`} onClick={() => setSupportOpen((value) => !value)} aria-label="Open customer support"><Icon name={supportOpen ? 'close' : 'chat'} size={23} /></button>}
      {!isAdminRoute && supportOpen && <div className="support-card"><span className="eyebrow">DOOM MOTORS SUPPORT</span><h3>How can we help?</h3><p>Our team is here daily, 10am–9pm.</p><a href="https://wa.me/923111222357" target="_blank" rel="noreferrer" className="button button-whatsapp">Chat on WhatsApp</a><a href="tel:03111222357" className="text-link">Call 03111-222357</a></div>}
      {!isAdminRoute && <MobileBottomNav onMenu={() => setDrawerOpen(true)} />}
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Toaster position="top-right" toastOptions={{ duration: 3500, style: { fontSize: '13px' } }} />
          <AppLayout />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

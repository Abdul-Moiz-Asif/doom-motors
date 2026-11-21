import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { formatPrice } from '../utils/formatPrice'

const initialCustomer = { name: '', email: '', phone: '', address: '', city: '' }

export default function CheckoutPage() {
  const { items, cartSubtotal, clearCart } = useCart()
  const { user } = useAuth()
  const [customer, setCustomer] = useState({
    ...initialCustomer,
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address?.street || '',
    city: user?.address?.city || '',
  })
  const [paymentMethod, setPaymentMethod] = useState('COD')
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const shipping = cartSubtotal >= 5000 || cartSubtotal === 0 ? 0 : 250

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/orders', {
        customer,
        paymentMethod,
        items: items.map((item) => ({ product: item._id, quantity: item.quantity })),
      })
      setOrder(data.order)
      clearCart()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'We could not place your order. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (order) return <main className="page-container order-confirmation"><div className="confirmation-check">✓</div><span className="eyebrow">ORDER RECEIVED</span><h1>Thanks for choosing<br /><em>Doom Motors.</em></h1><p>Your order is being prepared. We’ll be in touch with updates.</p><div className="order-number-card"><span>YOUR ORDER NUMBER</span><strong>{order.orderNumber}</strong><small>Keep this number to track your shipment.</small></div><div className="confirmation-actions"><Link className="button button-dark" to={`/track?orderNumber=${encodeURIComponent(order.orderNumber)}`}>Track your order</Link>{order.invoiceUrl && <a className="button button-outline" href={order.invoiceUrl} target="_blank" rel="noreferrer">Download invoice ↓</a>}</div><Link className="text-link" to="/products">Back to shopping →</Link></main>
  if (!items.length) return <main className="page-container empty-cart"><span className="eyebrow">CHECKOUT</span><h1>Your cart is empty.</h1><p>Add something to your cart before checking out.</p><Link className="button button-dark" to="/products">Browse products</Link></main>

  return (
    <main className="page-container checkout-page">
      <div className="page-title-block"><span className="eyebrow">SECURE CHECKOUT</span><h1>One last <em>step.</em></h1><p>Your next drive is almost upgraded.</p></div>
      <div className="checkout-layout"><form className="checkout-form" onSubmit={submit}>
        <section className="checkout-block"><span className="step-number">01</span><div><h2>Delivery details</h2><p>Where should we send your order?</p></div><div className="form-grid">
          {[['name', 'Full name', 'text'], ['email', 'Email address', 'email'], ['phone', 'Phone number', 'tel'], ['city', 'City', 'text']].map(([name, label, type]) => <label key={name}>{label}<input required type={type} value={customer[name]} onChange={(event) => setCustomer({ ...customer, [name]: event.target.value })} /></label>)}
          <label className="span-2">Street address<textarea required rows="3" value={customer.address} onChange={(event) => setCustomer({ ...customer, address: event.target.value })} /></label>
        </div></section>
        <section className="checkout-block"><span className="step-number">02</span><div><h2>Payment method</h2><p>Choose how you’d like to pay.</p></div><div className="payment-options"><label className={paymentMethod === 'COD' ? 'payment-option selected' : 'payment-option'}><input type="radio" name="payment" value="COD" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} /><span><b>Cash on Delivery</b><small>Pay when your order arrives</small></span><i>COD</i></label><label className={paymentMethod === 'Card_Simulated' ? 'payment-option selected' : 'payment-option'}><input type="radio" name="payment" value="Card_Simulated" checked={paymentMethod === 'Card_Simulated'} onChange={() => setPaymentMethod('Card_Simulated')} /><span><b>Card (simulated)</b><small>Demo payment option</small></span><i>VISA</i></label></div></section>
        {error && <p className="form-error" role="alert">{error}</p>}<button className="button button-yellow button-block checkout-submit" disabled={busy}>{busy ? 'Placing your order…' : `Place order · ${formatPrice(cartSubtotal + shipping)}`}</button>
      </form><aside className="order-summary checkout-summary"><span className="eyebrow">YOUR ORDER</span><h2>In the <em>garage.</em></h2><div className="checkout-items">{items.map((item) => <div key={item._id}><span>{item.title} <small>× {item.quantity}</small></span><b>{formatPrice(item.price * item.quantity)}</b></div>)}</div><div className="summary-row"><span>Subtotal</span><b>{formatPrice(cartSubtotal)}</b></div><div className="summary-row"><span>Delivery</span><b>{shipping ? formatPrice(shipping) : 'FREE'}</b></div><div className="summary-total"><span>Total</span><strong>{formatPrice(cartSubtotal + shipping)}</strong></div><p className="checkout-safe">🔒 Your information is handled securely.</p></aside></div>
    </main>
  )
}

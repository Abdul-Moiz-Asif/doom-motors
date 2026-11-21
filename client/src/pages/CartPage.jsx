import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../utils/formatPrice'

export default function CartPage() {
  const { items, cartSubtotal, updateQty, removeFromCart } = useCart()
  const shipping = cartSubtotal >= 5000 || cartSubtotal === 0 ? 0 : 250
  if (!items.length) return <main className="page-container empty-cart"><span className="empty-icon">◈</span><span className="eyebrow">YOUR NEXT UPGRADE IS WAITING</span><h1>Your cart is taking a breather.</h1><p>Explore the collection and find something made for your drive.</p><Link className="button button-dark" to="/products">Browse products</Link></main>
  return (
    <main className="page-container cart-page">
      <div className="page-title-block"><span className="eyebrow">YOUR GARAGE, YOUR RULES</span><h1>Shopping <em>cart</em></h1><p>{items.length} {items.length === 1 ? 'item' : 'items'} ready for your next drive</p></div>
      <div className="cart-layout"><section className="cart-items">{items.map((item) => <article className="cart-item" key={item._id}><Link to={`/product/${item.slug}`} className="cart-item-image"><img src={item.images?.[0]?.url || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=300&q=80'} alt={item.title} /></Link><div className="cart-item-info"><span className="eyebrow">{item.category}</span><Link to={`/product/${item.slug}`}><h2>{item.title}</h2></Link><span className="cart-sku">SKU {item.sku}</span><div className="quantity-control"><button onClick={() => updateQty(item._id, item.quantity - 1)} aria-label="Decrease quantity">−</button><span>{item.quantity}</span><button onClick={() => updateQty(item._id, Math.min(item.stock || 99, item.quantity + 1))} aria-label="Increase quantity">+</button></div></div><div className="cart-item-end"><strong>{formatPrice(item.price * item.quantity)}</strong><button className="remove-item" onClick={() => removeFromCart(item._id)}>Remove</button></div></article>)}</section>
        <aside className="order-summary"><span className="eyebrow">ORDER SUMMARY</span><h2>Almost <em>yours.</em></h2><div className="summary-row"><span>Subtotal</span><b>{formatPrice(cartSubtotal)}</b></div><div className="summary-row"><span>Delivery</span><b>{shipping ? formatPrice(shipping) : 'FREE'}</b></div>{cartSubtotal < 5000 && <p className="shipping-note">Spend {formatPrice(5000 - cartSubtotal)} more for free delivery.</p>}<div className="summary-total"><span>Total</span><strong>{formatPrice(cartSubtotal + shipping)}</strong></div><Link className="button button-yellow button-block" to="/checkout">Proceed to checkout →</Link><Link className="continue-shopping" to="/products">Continue shopping</Link></aside>
      </div>
    </main>
  )
}

import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import api from '../api/axios'
import Icon from './Icons'
import { formatPrice } from '../utils/formatPrice'

export default function ProductCard({ product, view = 'grid', showAddButton = true }) {
  const { user, refreshUser } = useAuth()
  const { addToCart } = useCart()
  const navigate = useNavigate()
  const photo = product.images?.[0]?.url || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=800&q=80'
  const years = product.compatibleCars?.length
    ? [...new Set(product.compatibleCars.map((car) => `${car.yearFrom}–${car.yearTo}`))].join(', ')
    : product.isUniversal ? 'Universal fit' : 'Vehicle specific'
  const wished = Boolean(user?.wishlist?.some((id) => String(id) === String(product._id)))

  const toggleWishlist = async () => {
    if (!user) return navigate('/login')
    try {
      await api.post(`/auth/wishlist/${product._id}`)
      await refreshUser()
    } catch (error) {
      if (error.response?.status === 401) navigate('/login')
    }
  }

  return (
    <article className={`product-card ${view === 'list' ? 'product-card-list' : ''}`}>
      <div className="product-card-image">
        <Link to={`/product/${product.slug}`} tabIndex={-1} aria-hidden="true"><img src={photo} alt={product.title} loading="lazy" /></Link>
        <span className="image-brand">DOOMMOTORS.PK</span>
        {product.onSale && <span className="product-sale">SALE</span>}
        <button className={`wishlist-button ${wished ? 'is-wished' : ''}`} onClick={toggleWishlist} aria-label="Toggle wishlist"><Icon name="heart" size={20} /></button>
      </div>
      <div className="product-card-content">
        <span className="product-kicker">{product.subCategory || product.category}</span>
        <Link className="product-title" to={`/product/${product.slug}`}>{product.title}</Link>
        <span className="product-years">{years}</span>
        <div className="product-price-row"><strong>{formatPrice(product.price)}</strong>{product.onSale && product.compareAtPrice && <del>{formatPrice(product.compareAtPrice)}</del>}</div>
        {showAddButton && <button className="button button-dark add-cart-button" onClick={() => addToCart(product)}><Icon name="bag" size={16} /> Quick Add to Cart</button>}
      </div>
    </article>
  )
}

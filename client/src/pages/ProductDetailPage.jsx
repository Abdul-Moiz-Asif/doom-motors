import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api/axios'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../utils/formatPrice'
import Icon from '../components/Icons'

export default function ProductDetailPage() {
  const { slug } = useParams()
  const [product, setProduct] = useState(null)
  const [error, setError] = useState('')
  const [quantity, setQuantity] = useState(1)
  const { addToCart } = useCart()

  useEffect(() => {
    api.get(`/products/${encodeURIComponent(slug)}`)
      .then(({ data }) => setProduct(data.product))
      .catch((requestError) => setError(requestError.response?.status === 404 ? 'This product could not be found.' : 'Product details are temporarily unavailable.'))
  }, [slug])

  if (error) return <main className="page-container"><div className="empty-state"><h1>Product unavailable</h1><p>{error}</p><Link className="button button-dark" to="/products">Back to shop</Link></div></main>
  if (!product) return <main className="page-container loading-line">Loading product details…</main>

  const image = product.images?.[0]?.url || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1200&q=80'
  return (
    <main className="page-container detail-page">
      <div className="breadcrumb"><Link to="/">Home</Link><span>/</span><Link to="/products">Products</Link><span>/</span><span>{product.title}</span></div>
      <div className="detail-layout">
        <div className="detail-gallery"><div className="detail-main-image"><img src={image} alt={product.title} /><span className="image-brand">DOOMMOTORS.PK</span></div><div className="detail-thumbnails"><img src={image} alt="" /><span>Authentic fit. Better drive.</span></div></div>
        <section className="detail-info">
          <span className="eyebrow">{product.category} / {product.subCategory}</span>
          <h1>{product.title}</h1>
          <p className="detail-sku">SKU <b>{product.sku}</b></p>
          <div className="detail-price">{formatPrice(product.price)} {product.onSale && product.compareAtPrice && <del>{formatPrice(product.compareAtPrice)}</del>}</div>
          <p className={`stock-status ${product.stock > 0 ? 'in-stock' : 'out-stock'}`}><i />{product.stock > 0 ? `${product.stock} in stock — ready to ship` : 'Currently out of stock'}</p>
          <p className="detail-description">{product.description}</p>
          <div className="compatibility-box"><b>FITMENT & COMPATIBILITY</b>{product.compatibleCars?.length ? product.compatibleCars.map((car) => <span key={`${car.make}-${car.model}`}>{car.make} {car.model} <small>({car.yearFrom}–{car.yearTo})</small></span>) : <span>{product.isUniversal ? 'Universal fit' : 'Contact us to confirm fitment'}</span>}</div>
          <div className="purchase-row"><div className="quantity-control"><button onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity">−</button><span>{quantity}</span><button onClick={() => setQuantity((value) => Math.min(product.stock || 1, value + 1))} aria-label="Increase quantity">+</button></div><button className="button button-dark" disabled={product.stock < 1} onClick={() => addToCart(product, quantity)}><Icon name="bag" size={18} /> Add to Cart</button><button className="button button-yellow" disabled={product.stock < 1} onClick={() => { addToCart(product, quantity); window.location.href = '/checkout' }}>Buy Now <Icon name="arrow" size={18} /></button></div>
          <div className="detail-promises"><span>✓ Secure checkout</span><span>✓ Pakistan-wide delivery</span><span>✓ Expert fitment support</span></div>
        </section>
      </div>
      <section className="specs-section"><span className="eyebrow">PRODUCT DETAILS</span><h2>Specifications</h2><div className="spec-table">{(product.specs || []).map((spec) => <div key={spec.label}><b>{spec.label}</b><span>{spec.value}</span></div>)}<div><b>Category</b><span>{product.category}</span></div><div><b>Availability</b><span>{product.stock > 0 ? 'In stock' : 'Out of stock'}</span></div></div></section>
    </main>
  )
}

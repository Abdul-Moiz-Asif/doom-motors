import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import ProductCard from '../components/ProductCard'
import { formatPrice } from '../utils/formatPrice'

const tabs = ['Profile', 'My Garage', 'My Orders', 'Wishlist']

function getProfile(user) {
  return {
    name: user?.name || '',
    phone: user?.phone || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    postalCode: user?.address?.postalCode || '',
  }
}

function getProductId(item) {
  return typeof item === 'string' ? item : item?._id
}

function getStatusClass(status) {
  return status?.toLowerCase().replaceAll(' ', '-') || 'pending'
}

export default function AccountPage() {
  const { user, refreshUser, logout } = useAuth()
  const { addToCart } = useCart()
  const [searchParams, setSearchParams] = useSearchParams()
  const [activeTab, setActiveTab] = useState(() => {
    const requestedTab = searchParams.get('tab')
    return tabs.find((tab) => tab.toLowerCase().replace(' ', '-') === requestedTab) || 'Profile'
  })
  const [profile, setProfile] = useState(() => getProfile(user))
  const [garageForm, setGarageForm] = useState({ make: '', model: '', year: '' })
  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [wishlistProducts, setWishlistProducts] = useState([])
  const [wishlistLoading, setWishlistLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    setProfile(getProfile(user))
  }, [user])

  useEffect(() => {
    let active = true
    if (activeTab !== 'My Orders') return undefined

    setOrdersLoading(true)
    setError('')
    api.get('/orders/my')
      .then(({ data }) => {
        if (active) setOrders(data.orders)
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load your orders.')
      })
      .finally(() => {
        if (active) setOrdersLoading(false)
      })

    return () => {
      active = false
    }
  }, [activeTab])

  useEffect(() => {
    let active = true
    if (activeTab !== 'Wishlist') return undefined

    setWishlistLoading(true)
    setError('')
    refreshUser()
      .then((freshUser) => {
        if (!active) return
        const products = (freshUser?.wishlist || [])
          .filter((product) => typeof product === 'object' && product !== null)
        setWishlistProducts(products)
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load your wishlist.')
      })
      .finally(() => {
        if (active) setWishlistLoading(false)
      })

    return () => {
      active = false
    }
  }, [activeTab, refreshUser])

  const showTab = (tab) => {
    setActiveTab(tab)
    setMessage('')
    setError('')
    setSearchParams(tab === 'Profile' ? {} : { tab: tab.toLowerCase().replace(' ', '-') }, { replace: true })
  }

  const saveProfile = async (event) => {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    setError('')
    try {
      await api.put('/auth/profile', {
        name: profile.name.trim(),
        phone: profile.phone.trim(),
        address: {
          street: profile.street.trim(),
          city: profile.city.trim(),
          postalCode: profile.postalCode.trim(),
        },
      })
      await refreshUser()
      setMessage('Your profile has been updated.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not save your profile.')
    } finally {
      setBusy(false)
    }
  }

  const addCar = async (event) => {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    setError('')
    try {
      await api.post('/auth/garage', { ...garageForm, year: Number(garageForm.year) })
      await refreshUser()
      setGarageForm({ make: '', model: '', year: '' })
      setMessage('Car added to your garage.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not add that car.')
    } finally {
      setBusy(false)
    }
  }

  const removeCar = async (carId) => {
    setBusy(true)
    setMessage('')
    setError('')
    try {
      await api.delete(`/auth/garage/${carId}`)
      await refreshUser()
      setMessage('Car removed from your garage.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not remove that car.')
    } finally {
      setBusy(false)
    }
  }

  const removeWishlistProduct = async (product) => {
    try {
      await api.post(`/auth/wishlist/${getProductId(product)}`)
      await refreshUser()
      setWishlistProducts((current) => current.filter((item) => getProductId(item) !== getProductId(product)))
      setMessage('Product removed from your wishlist.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update your wishlist.')
    }
  }

  const shopForCar = (car) => {
    navigate(`/products?make=${encodeURIComponent(car.make)}&model=${encodeURIComponent(car.model)}&year=${car.year}`)
  }

  const renderProfile = () => (
    <form className="account-form" onSubmit={saveProfile}>
      <div className="account-panel-heading">
        <div><span className="eyebrow">ACCOUNT DETAILS</span><h2>Profile</h2></div>
        <span className="account-email">{user.email}</span>
      </div>
      <div className="form-grid">
        <label className="span-2">Full name<input required value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} autoComplete="name" /></label>
        <label>Phone number<input required type="tel" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} autoComplete="tel" /></label>
        <label>City<input value={profile.city} onChange={(event) => setProfile({ ...profile, city: event.target.value })} autoComplete="address-level2" /></label>
        <label className="span-2">Shipping address<input value={profile.street} onChange={(event) => setProfile({ ...profile, street: event.target.value })} autoComplete="street-address" /></label>
        <label>Postal code<input value={profile.postalCode} onChange={(event) => setProfile({ ...profile, postalCode: event.target.value })} autoComplete="postal-code" /></label>
      </div>
      <div className="account-form-actions"><button className="button button-dark" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button><button type="button" className="account-logout" onClick={() => { logout(); navigate('/') }}>Sign out</button></div>
    </form>
  )

  const renderGarage = () => (
    <div>
      <div className="account-panel-heading"><div><span className="eyebrow">YOUR SAVED VEHICLES</span><h2>My Garage</h2></div><span className="account-count">{user.garage?.length || 0} cars</span></div>
      <form className="garage-add account-garage-form" onSubmit={addCar}>
        <input required placeholder="Make" aria-label="Car make" value={garageForm.make} onChange={(event) => setGarageForm({ ...garageForm, make: event.target.value })} />
        <input required placeholder="Model" aria-label="Car model" value={garageForm.model} onChange={(event) => setGarageForm({ ...garageForm, model: event.target.value })} />
        <input required type="number" min="1886" max={new Date().getFullYear() + 1} placeholder="Year" aria-label="Car year" value={garageForm.year} onChange={(event) => setGarageForm({ ...garageForm, year: event.target.value })} />
        <button className="button button-dark" disabled={busy}>{busy ? 'Adding…' : 'Add car +'}</button>
      </form>
      {user.garage?.length ? (
        <div className="garage-list">{user.garage.map((car) => (
          <article className="garage-card" key={car._id}>
            <div className="garage-car-mark">DM</div>
            <div className="garage-car-info"><span className="eyebrow">SAVED VEHICLE</span><h3>{car.make} {car.model}</h3><span>{car.year} model year</span></div>
            <div className="garage-card-actions"><button className="button button-yellow" onClick={() => shopForCar(car)}>Shop Parts For This Car →</button><button className="remove-item" onClick={() => removeCar(car._id)} disabled={busy}>Remove car</button></div>
          </article>
        ))}</div>
      ) : <div className="account-empty-state"><span className="account-empty-icon">◇</span><h3>Your garage is ready.</h3><p>Add your car and we’ll make finding compatible parts easier.</p></div>}
    </div>
  )

  const renderOrders = () => (
    <div>
      <div className="account-panel-heading"><div><span className="eyebrow">THE ROAD SO FAR</span><h2>My Orders</h2></div></div>
      {ordersLoading ? <p className="account-loading">Loading your orders…</p> : orders.length ? (
        <div className="account-orders">{orders.map((order) => (
          <article className="account-order-card" key={order._id}>
            <div className="account-order-heading">
              <div><span className="eyebrow">ORDER NUMBER</span><b>{order.orderNumber}</b></div>
              <span className={`order-status-badge order-status-${getStatusClass(order.status)}`}>{order.status}</span>
            </div>
            <div className="account-order-meta"><span>Placed {new Date(order.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span><strong>{formatPrice(order.totalAmount)}</strong></div>
            <div className="account-order-items">
              {order.items?.map((item, index) => <div key={item._id || `${item.product}-${index}`}><span>{item.title} <small>× {item.quantity}</small></span><b>{formatPrice(item.price * item.quantity)}</b></div>)}
            </div>
            <div className="account-order-actions">
              <Link className="button button-dark" to={`/track?orderNumber=${encodeURIComponent(order.orderNumber)}`}>Track order →</Link>
              {order.invoiceUrl ? <a className="button button-outline" href={order.invoiceUrl} target="_blank" rel="noreferrer">Download PDF Invoice ↓</a> : <button className="button button-outline" disabled title="Invoice is not available yet">Invoice not available</button>}
            </div>
          </article>
        ))}</div>
      ) : <div className="account-empty-state"><span className="account-empty-icon">↗</span><h3>No orders just yet.</h3><p>When you place an order, its status and invoice will appear here.</p><Link className="button button-dark" to="/products">Explore products</Link></div>}
    </div>
  )

  const renderWishlist = () => (
    <div>
      <div className="account-panel-heading"><div><span className="eyebrow">SAVED FOR THE NEXT DRIVE</span><h2>Wishlist</h2></div><span className="account-count">{wishlistProducts.length} items</span></div>
      {wishlistLoading ? <p className="account-loading">Loading your wishlist…</p> : wishlistProducts.length ? (
        <div className="wishlist-grid">{wishlistProducts.map((product) => (
          <article className="wishlist-product" key={getProductId(product)}>
            <ProductCard product={product} showAddButton={false} />
            <div className="wishlist-product-actions"><button className="button button-dark" onClick={() => addToCart(product)}>Quick Add to Cart</button><button className="wishlist-remove" onClick={() => removeWishlistProduct(product)}>Remove from wishlist</button></div>
          </article>
        ))}</div>
      ) : <div className="account-empty-state"><span className="account-empty-icon">♡</span><h3>Keep the good ones close.</h3><p>Tap the heart on a product to save it to your wishlist.</p><Link className="button button-dark" to="/products">Browse products</Link></div>}
    </div>
  )

  const content = {
    Profile: renderProfile,
    'My Garage': renderGarage,
    'My Orders': renderOrders,
    Wishlist: renderWishlist,
  }[activeTab]()

  return (
    <main className="page-container account-page">
      <div className="page-title-block account-title-block"><span className="eyebrow">YOUR DOOM MOTORS GARAGE</span><h1>Welcome, <em>{user.name.split(' ')[0]}.</em></h1><p>Manage your profile, cars, orders and saved products.</p></div>
      <div className="account-layout">
        <aside className="account-sidebar">
          <div className="account-member"><span className="account-avatar">{user.name.slice(0, 1).toUpperCase()}</span><div><b>{user.name}</b><small>{user.email}</small></div></div>
          <nav className="account-tabs" aria-label="Account sections">{tabs.map((tab) => <button key={tab} className={activeTab === tab ? 'selected' : ''} onClick={() => showTab(tab)}>{tab}<span>→</span></button>)}</nav>
          <Link className="account-back-shop" to="/products">Continue shopping <span>↗</span></Link>
        </aside>
        <section className="account-panel">
          {content}
          {message && <p className="form-message account-feedback" role="status">{message}</p>}
          {error && <p className="form-error account-feedback" role="alert">{error}</p>}
        </section>
      </div>
    </main>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import Icon from '../components/Icons'
import { CATEGORIES } from '../config/categories'
import { formatPrice } from '../utils/formatPrice'
import './AdminPage.css'

const adminTabs = [
  { id: 'overview', label: 'Overview & Analytics', mark: '▦' },
  { id: 'products', label: 'Products Manager', mark: '◈' },
  { id: 'orders', label: 'Orders Manager', mark: '▤' },
  { id: 'branches', label: 'Branches & PPF', mark: '⌖' },
  { id: 'demand', label: 'Products on Demand', mark: '↗' },
  { id: 'users', label: 'Users', mark: '◎' },
]
const ORDER_STATUSES = ['Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled']
const DEMAND_STATUSES = ['Open', 'Sourced', 'Closed']
const EMPTY_PRODUCT = {
  title: '',
  slug: '',
  sku: '',
  category: CATEGORIES[1],
  subCategory: '',
  price: '',
  compareAtPrice: '',
  stock: '10',
  description: '',
  onSale: false,
  featured: false,
  isUniversal: false,
  compatibleCars: [],
}
const EMPTY_BRANCH = {
  name: '',
  city: '',
  type: 'Accessories',
  address: '',
  hours: 'Open 10:00 AM – 9:00 PM, all week',
  phones: '',
  whatsapp: '',
  mapUrl: '',
  image: '',
}
const EMPTY_PPF = { vehicleTier: '', filmType: '', warrantyYears: '', price: '', features: '' }

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || fallback
}

async function loadAllProducts() {
  const firstPage = await api.get('/products', { params: { page: 1, limit: 100 } })
  const { products, pagination } = firstPage.data
  if (pagination.pages <= 1) return products
  const remaining = await Promise.all(
    Array.from({ length: pagination.pages - 1 }, (_, index) =>
      api.get('/products', { params: { page: index + 2, limit: 100 } }),
    ),
  )
  return [...products, ...remaining.flatMap(({ data }) => data.products)]
}

function AdminPage() {
  const { user, logout } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [today] = useState(() => new Date())
  const navigate = useNavigate()

  const signOut = () => {
    logout()
    navigate('/')
  }

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'products':
        return <ProductsManager />
      case 'orders':
        return <OrdersManager />
      case 'branches':
        return <BranchesManager />
      case 'demand':
        return <DemandManager />
      case 'users':
        return <UsersManager />
      default:
        return <OverviewPanel onShowOrders={() => setActiveTab('orders')} />
    }
  }

  return (
    <main className="admin-console">
      {sidebarOpen && <button className="admin-sidebar-scrim" onClick={() => setSidebarOpen(false)} aria-label="Close admin menu" />}
      <aside className={`admin-sidebar ${sidebarOpen ? 'admin-sidebar-open' : ''}`}>
        <Link className="admin-brand" to="/"><span>DOOM</span><b>MOTORS.PK</b></Link>
        <div className="admin-workspace"><span className="admin-workspace-icon">D</span><span><b>Admin workspace</b><small>DOOM MOTORS / PAKISTAN</small></span><i>⌄</i></div>
        <span className="admin-nav-label">WORKSPACE</span>
        <nav className="admin-nav" aria-label="Admin sections">
          {adminTabs.map((tab) => (
            <button key={tab.id} className={activeTab === tab.id ? 'active' : ''} onClick={() => { setActiveTab(tab.id); setSidebarOpen(false) }}>
              <span className="admin-nav-mark">{tab.mark}</span><span>{tab.label}</span>{tab.id === 'demand' && <i className="admin-nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <Link to="/" className="admin-sidebar-link"><span>↖</span> View storefront</Link>
          <button className="admin-user-card" onClick={signOut}>
            <span className="admin-user-avatar">{user?.name?.slice(0, 1).toUpperCase() || 'A'}</span>
            <span><b>{user?.name || 'Administrator'}</b><small>Administrator</small></span>
            <span className="admin-signout" aria-label="Sign out">↗</span>
          </button>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <button className="admin-mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open admin menu"><Icon name="menu" /></button>
          <div className="admin-topbar-crumb"><span>Workspace</span><b>/</b><strong>{adminTabs.find((tab) => tab.id === activeTab)?.label}</strong></div>
          <div className="admin-topbar-actions"><span className="admin-live-dot" /> LIVE SYSTEM <span className="admin-topbar-divider" /><span className="admin-date">{today.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span></div>
        </header>
        <div className="admin-content">{renderActiveTab()}</div>
      </section>
    </main>
  )
}

function PanelHeading({ eyebrow, title, description, action }) {
  return (
    <div className="admin-panel-heading">
      <div><span className="admin-eyebrow">{eyebrow}</span><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {action}
    </div>
  )
}

function LoadingPanel({ children = 'Loading data…' }) {
  return <div className="admin-loading"><span className="admin-spinner" />{children}</div>
}

function EmptyTable({ children, columns = 1 }) {
  return <tr><td colSpan={columns} className="admin-empty-row">{children}</td></tr>
}

function getAnalysisItems(items) {
  if (Array.isArray(items)) return items
  if (items == null || items === '') return []
  return [items]
}

function formatAnalysisItem(item) {
  if (typeof item === 'string' || typeof item === 'number') return String(item)
  if (!item || typeof item !== 'object') return String(item)
  if (item.title || item.name || item.message) {
    return [item.title || item.name || item.message, item.description].filter(Boolean).join(' — ')
  }
  return Object.entries(item)
    .map(([key, value]) => `${key}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
    .join(' · ')
}

function AnalysisListCard({ title, items }) {
  const entries = getAnalysisItems(items)
  return (
    <section className="admin-analysis-card">
      <h3>{title}</h3>
      {entries.length ? (
        <ul>{entries.map((item, index) => <li key={`${title}-${index}`}>{formatAnalysisItem(item)}</li>)}</ul>
      ) : <p className="admin-analysis-empty">No items returned.</p>}
    </section>
  )
}

function OverviewPanel({ onShowOrders }) {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState('')

  const loadStats = useCallback(async () => {
    try {
      setError('')
      const { data } = await api.get('/admin/stats')
      setStats(data)
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load analytics.'))
    }
  }, [])

  useEffect(() => { loadStats() }, [loadStats])

  const runAnalysis = async () => {
    setAnalysisLoading(true)
    setAnalysisError('')
    try {
      const { data } = await api.post('/admin/ai-analysis')
      setAnalysis(data?.analysis || data)
    } catch (requestError) {
      setAnalysisError(getErrorMessage(requestError, 'Could not run AI analysis.'))
    } finally {
      setAnalysisLoading(false)
    }
  }

  const statuses = stats?.ordersByStatus || {}
  const orderCount = Object.values(statuses).reduce((sum, value) => sum + value, 0)
  const generatedAt = analysis?.generatedAt ? new Date(analysis.generatedAt) : null
  const statusColors = {
    Pending: '#f1b925',
    Confirmed: '#38a879',
    Dispatched: '#5e8de0',
    Delivered: '#80b553',
    Cancelled: '#da6964',
  }

  return (
    <div className="admin-page-content">
      <PanelHeading
        eyebrow="YOUR BUSINESS, AT A GLANCE"
        title="Overview & Analytics"
        description={`Welcome back. Here’s what’s happening with Doom Motors today.`}
        action={<button className="admin-refresh-button" onClick={loadStats}>↻ <span>Refresh</span></button>}
      />
      {error && <div className="admin-inline-error" role="alert">{error}</div>}
      {!stats ? <LoadingPanel /> : <>
        <div className="admin-kpis">
          <KpiCard label="Total Revenue" value={formatPrice(stats.totalRevenue)} icon="Rs" change="All-time revenue" />
          <KpiCard label="Total Orders" value={stats.totalOrders.toLocaleString()} icon="▤" change="Across all order statuses" />
          <KpiCard label="Total Customers" value={(stats.totalCustomers ?? stats.totalUsers).toLocaleString()} icon="◎" change="Registered customer accounts" />
          <KpiCard label="Low Stock Alert" value={(stats.lowStockProducts || []).length.toLocaleString()} icon="!" change="Products with 5 or fewer units" warning={stats.lowStockProducts?.length > 0} />
        </div>

        <div className="admin-overview-grid">
          <section className="admin-card admin-status-card">
            <div className="admin-card-heading"><div><span className="admin-eyebrow">FULFILMENT</span><h2>Order status breakdown</h2></div><b className="admin-card-caption">{orderCount} total</b></div>
            <div className="status-bar" aria-label="Orders by status">
              {ORDER_STATUSES.map((status) => {
                const count = statuses[status] || 0
                return <span key={status} title={`${status}: ${count}`} style={{ width: `${orderCount ? Math.max(count / orderCount * 100, count ? 2 : 0) : 0}%`, background: statusColors[status] }} />
              })}
            </div>
            <div className="status-legend">{ORDER_STATUSES.map((status) => <div key={status}><span style={{ background: statusColors[status] }} /><span>{status}</span><b>{statuses[status] || 0}</b></div>)}</div>
          </section>
          <section className="admin-card admin-ai-card">
            <div className="admin-ai-icon">✳</div><span className="admin-eyebrow">AUTOMATION / N8N</span><h2>AI Order Analysis <span>(n8n)</span></h2>
            <p>Get a clear read on sales trends, fulfilment patterns and what customers are asking for.</p>
            <button className="admin-ai-button" onClick={runAnalysis} disabled={analysisLoading} aria-busy={analysisLoading}>
              {analysisLoading ? <><span className="admin-spinner" /> Running analysis…</> : <>✦ &nbsp; Run AI Analysis <span>→</span></>}
            </button>
          </section>
        </div>

        {analysisError && <div className="admin-inline-error" role="alert">{analysisError}</div>}
        {analysis && <section className="admin-analysis-results" aria-live="polite">
          <div className="admin-analysis-heading">
            <div><span className="admin-eyebrow">N8N WORKFLOW RESULTS</span><h2>AI analysis</h2></div>
            {generatedAt && !Number.isNaN(generatedAt.getTime()) && <time dateTime={generatedAt.toISOString()}>{generatedAt.toLocaleString()}</time>}
          </div>
          <article className="admin-analysis-summary"><span>SUMMARY</span><p>{analysis.summary || 'No summary was provided.'}</p></article>
          <div className="admin-analysis-grid">
            <AnalysisListCard title="Top insights" items={analysis.topInsights} />
            <AnalysisListCard title="Low-stock alerts" items={analysis.lowStockAlerts} />
            <AnalysisListCard title="Risk flags" items={analysis.riskFlags} />
            <AnalysisListCard title="Recommended actions" items={analysis.recommendedActions} />
          </div>
        </section>}

        <section className="admin-card admin-table-card">
          <div className="admin-card-heading"><div><span className="admin-eyebrow">LATEST ACTIVITY</span><h2>Recent Orders</h2></div><button className="admin-text-action" onClick={onShowOrders}>View all orders →</button></div>
          <OrdersTable orders={stats.recentOrders || []} compact />
        </section>
        {stats.lowStockProducts?.length > 0 && <section className="admin-card admin-low-stock">
          <div className="admin-card-heading"><div><span className="admin-eyebrow">INVENTORY ALERT</span><h2>Needs a restock</h2></div><button className="admin-text-action" onClick={() => toast('Open Products Manager to update inventory.')}>Manage inventory →</button></div>
          <div className="low-stock-list">{stats.lowStockProducts.slice(0, 5).map((product) => <div key={product._id}><span>{product.title}</span><b>{product.stock} left</b></div>)}</div>
        </section>}
      </>}
    </div>
  )
}

function KpiCard({ label, value, icon, change, warning }) {
  return <article className={`admin-kpi-card ${warning ? 'kpi-warning' : ''}`}><div className="admin-kpi-top"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{change}</small></article>
}

function OrdersTable({ orders, compact = false, onStatusChange, onResend }) {
  const statuses = ORDER_STATUSES
  return (
    <div className="admin-table-scroll">
      <table className="admin-table">
        <thead><tr><th>ORDER</th><th>CUSTOMER</th><th>DATE</th><th>TOTAL</th><th>STATUS</th>{!compact && <th>INVOICE</th>}</tr></thead>
        <tbody>
          {orders.length ? orders.map((order) => <tr key={order._id}>
            <td><b className="admin-order-number">{order.orderNumber}</b><small>{order.items?.length || 0} line items</small></td>
            <td><b>{order.customer?.name || order.user?.name || 'Guest'}</b><small>{order.customer?.email || order.user?.email}</small></td>
            <td>{new Date(order.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</td>
            <td><b>{formatPrice(order.totalAmount)}</b></td>
            <td>{compact ? <span className={`order-status-badge order-status-${order.status?.toLowerCase()}`}>{order.status}</span> : <select className={`admin-status-select admin-status-${order.status?.toLowerCase()}`} aria-label={`Status for ${order.orderNumber}`} value={order.status} onChange={(event) => onStatusChange(order, event.target.value)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select>}</td>
            {!compact && <td><div className="admin-invoice-actions">{order.invoiceUrl ? <a href={order.invoiceUrl} target="_blank" rel="noreferrer">View PDF ↗</a> : <span className="admin-no-invoice">No invoice</span>}<button disabled={!order.invoiceUrl} onClick={() => onResend(order)}>Resend Email</button></div></td>}
          </tr>) : <EmptyTable columns={compact ? 5 : 6}>No orders found.</EmptyTable>}
        </tbody>
      </table>
    </div>
  )
}

function ProductsManager() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)

  const loadProducts = useCallback(async () => {
    setLoading(true)
    try {
      setProducts(await loadAllProducts())
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load products.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadProducts() }, [loadProducts])

  const deleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.title}"? This cannot be undone.`)) return
    try {
      await api.delete(`/products/${product._id}`)
      setProducts((current) => current.filter((item) => item._id !== product._id))
      toast.success('Product deleted.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not delete product.'))
    }
  }

  const visibleProducts = products.filter((product) =>
    [product.title, product.sku, product.category].some((value) => value?.toLowerCase().includes(query.toLowerCase())),
  )

  const openNewProduct = () => { setEditingProduct(null); setModalOpen(true) }
  const openEditProduct = (product) => { setEditingProduct(product); setModalOpen(true) }

  return <div className="admin-page-content">
    <PanelHeading eyebrow="CATALOG & INVENTORY" title="Products Manager" description="Manage product details, pricing, fitment and stock." action={<button className="admin-primary-button" onClick={openNewProduct}>＋ Add Product</button>} />
    <section className="admin-card admin-table-card"><div className="admin-card-heading admin-manager-toolbar"><div><span className="admin-eyebrow">PRODUCT CATALOG</span><h2>{products.length} products</h2></div><label className="admin-search"><Icon name="search" size={17} /><input placeholder="Search title, SKU or category" value={query} onChange={(event) => setQuery(event.target.value)} /></label></div>
      {loading ? <LoadingPanel /> : <div className="admin-table-scroll"><table className="admin-table">
        <thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>FITMENT</th><th>ACTIONS</th></tr></thead>
        <tbody>{visibleProducts.length ? visibleProducts.map((product) => <tr key={product._id}>
          <td><div className="admin-product-cell"><img src={product.images?.[0]?.url || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=120&q=60'} alt="" /><span><b>{product.title}</b><small>{product.sku}</small></span></div></td>
          <td>{product.category}<small>{product.subCategory}</small></td>
          <td><b>{formatPrice(product.price)}</b>{product.onSale && <small className="admin-sale-price">Was {formatPrice(product.compareAtPrice)}</small>}</td>
          <td><span className={`stock-pill ${product.stock <= 5 ? 'stock-low' : ''}`}>{product.stock} in stock</span></td>
          <td>{product.isUniversal ? 'Universal' : `${product.compatibleCars?.length || 0} vehicles`}</td>
          <td><div className="admin-row-actions"><button onClick={() => openEditProduct(product)}>Edit</button><button className="danger-action" onClick={() => deleteProduct(product)}>Delete</button></div></td>
        </tr>) : <EmptyTable columns={6}>No products match that search.</EmptyTable>}</tbody>
      </table></div>}
    </section>
    {modalOpen && <ProductModal product={editingProduct} onClose={() => setModalOpen(false)} onSaved={(product, isNew) => {
      setProducts((current) => isNew ? [product, ...current] : current.map((item) => item._id === product._id ? product : item))
      setModalOpen(false)
    }} />}
  </div>
}

function ProductModal({ product, onClose, onSaved }) {
  const [form, setForm] = useState(() => product ? {
    ...EMPTY_PRODUCT,
    ...product,
    price: String(product.price),
    compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : '',
    stock: String(product.stock),
    compatibleCars: product.compatibleCars || [],
  } : EMPTY_PRODUCT)
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }))
  const updateCar = (index, field, value) => update('compatibleCars', form.compatibleCars.map((car, carIndex) => carIndex === index ? { ...car, [field]: value } : car))

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    const body = new FormData()
    const slug = form.slug.trim() || form.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const data = {
      ...form,
      slug,
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : undefined,
      stock: Number(form.stock),
      onSale: Boolean(form.onSale),
      compatibleCars: form.compatibleCars.map((car) => ({
        make: car.make,
        model: car.model,
        yearFrom: Number(car.yearFrom),
        yearTo: Number(car.yearTo),
      })),
    }
    for (const [key, value] of Object.entries(data)) {
      if (['images', 'specs', 'compatibleCars'].includes(key)) body.append(key, JSON.stringify(value || []))
      else if (value !== undefined && value !== null) body.append(key, String(value))
    }
    files.forEach((file) => body.append('images', file))

    try {
      const endpoint = product ? `/products/${product._id}` : '/products'
      const response = await api.request({ method: product ? 'put' : 'post', url: endpoint, data: body })
      toast.success(product ? 'Product updated.' : 'Product created.')
      onSaved(response.data.product, !product)
    } catch (requestError) {
      const message = getErrorMessage(requestError, 'Could not save product.')
      setError(message)
      toast.error(message)
    } finally {
      setBusy(false)
    }
  }

  return <Modal title={product ? 'Edit Product' : 'Add Product'} onClose={onClose} wide>
    <form className="admin-product-form" onSubmit={submit}>
      <div className="admin-modal-grid">
        <label className="span-2">Product title<input required value={form.title} onChange={(event) => update('title', event.target.value)} /></label>
        <label>Slug<input value={form.slug} onChange={(event) => update('slug', event.target.value)} placeholder="auto-generated-from-title" /></label>
        <label>SKU<input required value={form.sku} onChange={(event) => update('sku', event.target.value)} /></label>
        <label>Category<select required value={form.category} onChange={(event) => update('category', event.target.value)}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
        <label>Subcategory<input value={form.subCategory || ''} onChange={(event) => update('subCategory', event.target.value)} /></label>
        <label>Price (PKR)<input required type="number" min="0" value={form.price} onChange={(event) => update('price', event.target.value)} /></label>
        <label>Compare-at / sale price<input type="number" min="0" value={form.compareAtPrice} onChange={(event) => update('compareAtPrice', event.target.value)} /></label>
        <label>Stock quantity<input required type="number" min="0" value={form.stock} onChange={(event) => update('stock', event.target.value)} /></label>
        <label className="span-2">Description<textarea required rows="3" value={form.description} onChange={(event) => update('description', event.target.value)} /></label>
        <label className="span-2">Product images <span className="admin-file-input"><input type="file" multiple accept="image/*" onChange={(event) => setFiles(Array.from(event.target.files || []))} />{files.length ? `${files.length} image(s) selected` : product?.images?.length ? 'Choose new images to replace current images' : 'Choose one or more images'}</span></label>
        <div className="admin-checkbox-row span-2"><label><input type="checkbox" checked={form.onSale} onChange={(event) => update('onSale', event.target.checked)} /> On sale</label><label><input type="checkbox" checked={form.featured} onChange={(event) => update('featured', event.target.checked)} /> Featured</label><label><input type="checkbox" checked={form.isUniversal} onChange={(event) => update('isUniversal', event.target.checked)} /> Universal fit</label></div>
      </div>
      <div className="admin-compatible-section">
        <div className="admin-compatible-heading"><div><b>Compatible Cars</b><small>Add supported vehicle years and models.</small></div><button type="button" className="admin-small-add" onClick={() => update('compatibleCars', [...form.compatibleCars, { make: '', model: '', yearFrom: '', yearTo: '' }])}>＋ Add vehicle</button></div>
        {form.compatibleCars.map((car, index) => <div className="compatible-car-row" key={`${index}-${car._id || 'new'}`}>
          <input required placeholder="Make" value={car.make} onChange={(event) => updateCar(index, 'make', event.target.value)} />
          <input required placeholder="Model" value={car.model} onChange={(event) => updateCar(index, 'model', event.target.value)} />
          <input required type="number" placeholder="Year from" value={car.yearFrom} onChange={(event) => updateCar(index, 'yearFrom', event.target.value)} />
          <input required type="number" placeholder="Year to" value={car.yearTo} onChange={(event) => updateCar(index, 'yearTo', event.target.value)} />
          <button type="button" className="compatible-remove" aria-label="Remove compatible car" onClick={() => update('compatibleCars', form.compatibleCars.filter((_, carIndex) => carIndex !== index))}>×</button>
        </div>)}
      </div>
      {error && <p className="admin-form-error">{error}</p>}
      <div className="admin-modal-actions"><button type="button" className="admin-secondary-button" onClick={onClose}>Cancel</button><button className="admin-primary-button" disabled={busy}>{busy ? 'Saving…' : product ? 'Save changes' : 'Create product'}</button></div>
    </form>
  </Modal>
}

function OrdersManager() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

  const loadOrders = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/orders')
      setOrders(data.orders)
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load orders.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadOrders() }, [loadOrders])

  const changeStatus = async (order, status) => {
    try {
      const { data } = await api.patch(`/orders/${order._id}/status`, { status })
      setOrders((current) => current.map((item) => item._id === order._id ? data.order : item))
      toast.success(`${order.orderNumber} updated to ${status}.`)
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not update order status.'))
    }
  }

  const resendInvoice = async (order) => {
    try {
      const { data } = await api.post(`/orders/${order._id}/resend-invoice`)
      toast.success(data.message || `Invoice email sent for ${order.orderNumber}.`)
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not resend invoice email.'))
    }
  }

  const filteredOrders = orders.filter((order) =>
    [order.orderNumber, order.customer?.name, order.customer?.email, order.status]
      .some((value) => value?.toLowerCase().includes(query.toLowerCase())),
  )

  return <div className="admin-page-content">
    <PanelHeading eyebrow="CUSTOMER FULFILMENT" title="Orders Manager" description="Review orders, keep status up to date, and resend invoice emails." action={<button className="admin-refresh-button" onClick={loadOrders}>↻ <span>Refresh</span></button>} />
    <section className="admin-card admin-table-card"><div className="admin-card-heading admin-manager-toolbar"><div><span className="admin-eyebrow">ALL ORDERS</span><h2>{orders.length} orders</h2></div><label className="admin-search"><Icon name="search" size={17} /><input placeholder="Search order or customer" value={query} onChange={(event) => setQuery(event.target.value)} /></label></div>
      {loading ? <LoadingPanel /> : <OrdersTable orders={filteredOrders} onStatusChange={changeStatus} onResend={resendInvoice} />}
    </section>
  </div>
}

function BranchesManager() {
  const [branches, setBranches] = useState([])
  const [packages, setPackages] = useState([])
  const [loading, setLoading] = useState(true)
  const [branchForm, setBranchForm] = useState(EMPTY_BRANCH)
  const [ppfForm, setPpfForm] = useState(EMPTY_PPF)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [branchResponse, ppfResponse] = await Promise.all([api.get('/branches'), api.get('/ppf')])
      setBranches(branchResponse.data.branches)
      setPackages(ppfResponse.data.packages)
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load branches and PPF packages.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const addBranch = async (event) => {
    event.preventDefault()
    try {
      const payload = {
        ...branchForm,
        phones: branchForm.phones.split(',').map((phone) => phone.trim()).filter(Boolean),
      }
      const { data } = await api.post('/branches', payload)
      setBranches((current) => [...current, data.branch])
      setBranchForm(EMPTY_BRANCH)
      toast.success('Branch added.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not add branch.'))
    }
  }

  const deleteBranch = async (branch) => {
    if (!window.confirm(`Delete ${branch.name}?`)) return
    try {
      await api.delete(`/branches/${branch._id}`)
      setBranches((current) => current.filter((item) => item._id !== branch._id))
      toast.success('Branch deleted.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not delete branch.'))
    }
  }

  const addPackage = async (event) => {
    event.preventDefault()
    try {
      const payload = {
        ...ppfForm,
        warrantyYears: Number(ppfForm.warrantyYears),
        price: Number(ppfForm.price),
        features: ppfForm.features.split('\n').map((feature) => feature.trim()).filter(Boolean),
      }
      const { data } = await api.post('/ppf', payload)
      setPackages((current) => [...current, data.package])
      setPpfForm(EMPTY_PPF)
      toast.success('PPF package added.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not add PPF package.'))
    }
  }

  const deletePackage = async (packageDetails) => {
    if (!window.confirm(`Delete ${packageDetails.vehicleTier} — ${packageDetails.filmType}?`)) return
    try {
      await api.delete(`/ppf/${packageDetails._id}`)
      setPackages((current) => current.filter((item) => item._id !== packageDetails._id))
      toast.success('PPF package deleted.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not delete PPF package.'))
    }
  }

  const updateBranchForm = (event) => setBranchForm({ ...branchForm, [event.target.name]: event.target.value })
  const updatePpfForm = (event) => setPpfForm({ ...ppfForm, [event.target.name]: event.target.value })

  return <div className="admin-page-content">
    <PanelHeading eyebrow="LOCATIONS & SPECIALIST SERVICES" title="Branches & PPF" description="Keep store locations and paint protection packages up to date." action={<button className="admin-refresh-button" onClick={loadData}>↻ <span>Refresh</span></button>} />
    {loading ? <LoadingPanel /> : <div className="admin-branch-columns">
      <div className="admin-branch-column">
        <section className="admin-card admin-form-card"><div className="admin-card-heading"><div><span className="admin-eyebrow">STORE NETWORK</span><h2>Add a branch</h2></div></div>
          <form className="admin-form-grid" onSubmit={addBranch}>
            <label>Branch name<input required name="name" value={branchForm.name} onChange={updateBranchForm} /></label>
            <label>City<input required name="city" value={branchForm.city} onChange={updateBranchForm} /></label>
            <label>Branch type<select name="type" value={branchForm.type} onChange={updateBranchForm}><option>Accessories</option><option>PPF & Detailing</option></select></label>
            <label className="span-2">Address<input required name="address" value={branchForm.address} onChange={updateBranchForm} /></label>
            <label className="span-2">Phone numbers<input required name="phones" placeholder="0300-0000000, 0321-0000000" value={branchForm.phones} onChange={updateBranchForm} /></label>
            <label className="span-2">Opening hours<input name="hours" value={branchForm.hours} onChange={updateBranchForm} /></label>
            <button className="admin-primary-button span-2">Add branch</button>
          </form>
        </section>
        <section className="admin-card admin-list-card"><div className="admin-card-heading"><div><span className="admin-eyebrow">ACTIVE LOCATIONS</span><h2>{branches.length} branches</h2></div></div>
          {branches.map((branch) => <div className="admin-entity-row" key={branch._id}><span className="admin-entity-icon">⌖</span><span className="admin-entity-main"><b>{branch.name}</b><small>{branch.city} · {branch.type}<br />{branch.address}</small></span><button className="admin-icon-danger" onClick={() => deleteBranch(branch)} aria-label={`Delete ${branch.name}`}>×</button></div>)}
          {!branches.length && <p className="admin-blank-message">No branches added.</p>}
        </section>
      </div>
      <div className="admin-branch-column">
        <section className="admin-card admin-form-card"><div className="admin-card-heading"><div><span className="admin-eyebrow">PAINT PROTECTION</span><h2>Add a PPF package</h2></div></div>
          <form className="admin-form-grid" onSubmit={addPackage}>
            <label className="span-2">Vehicle tier<input required name="vehicleTier" placeholder="Sedan (Civic / Corolla / City)" value={ppfForm.vehicleTier} onChange={updatePpfForm} /></label>
            <label>Film type<input required name="filmType" placeholder="Clear Gloss TPU" value={ppfForm.filmType} onChange={updatePpfForm} /></label>
            <label>Warranty years<input required type="number" min="1" name="warrantyYears" value={ppfForm.warrantyYears} onChange={updatePpfForm} /></label>
            <label>Price (PKR)<input required type="number" min="0" name="price" value={ppfForm.price} onChange={updatePpfForm} /></label>
            <label className="span-2">Features <small>One feature per line</small><textarea rows="3" name="features" value={ppfForm.features} onChange={updatePpfForm} /></label>
            <button className="admin-primary-button span-2">Add PPF package</button>
          </form>
        </section>
        <section className="admin-card admin-list-card"><div className="admin-card-heading"><div><span className="admin-eyebrow">PRICE LOOKUP</span><h2>{packages.length} PPF packages</h2></div></div>
          {packages.map((item) => <div className="admin-entity-row" key={item._id}><span className="admin-entity-icon admin-ppf-icon">✳</span><span className="admin-entity-main"><b>{item.vehicleTier}</b><small>{item.filmType} · {item.warrantyYears} year warranty</small></span><strong className="admin-entity-price">{formatPrice(item.price)}</strong><button className="admin-icon-danger" onClick={() => deletePackage(item)} aria-label="Delete PPF package">×</button></div>)}
          {!packages.length && <p className="admin-blank-message">No PPF packages added.</p>}
        </section>
      </div>
    </div>}
  </div>
}

function DemandManager() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  const loadRequests = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/demand')
      setRequests(data.requests)
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load product requests.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadRequests() }, [loadRequests])

  const updateStatus = async (request, status) => {
    try {
      const { data } = await api.patch(`/demand/${request._id}`, { status })
      setRequests((current) => current.map((item) => item._id === request._id ? data.request : item))
      toast.success(`Request marked ${status.toLowerCase()}.`)
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not update request status.'))
    }
  }

  return <div className="admin-page-content">
    <PanelHeading eyebrow="CUSTOMER REQUESTS" title="Products on Demand" description="Help customers find the parts they need, even when they’re not on the shelf." action={<button className="admin-refresh-button" onClick={loadRequests}>↻ <span>Refresh</span></button>} />
    <section className="admin-card admin-table-card"><div className="admin-card-heading"><div><span className="admin-eyebrow">SOURCING PIPELINE</span><h2>{requests.length} requests</h2></div></div>
      {loading ? <LoadingPanel /> : <div className="admin-table-scroll"><table className="admin-table">
        <thead><tr><th>CUSTOMER</th><th>VEHICLE</th><th>PRODUCT NEEDED</th><th>CONTACT</th><th>STATUS</th><th>REQUESTED</th></tr></thead>
        <tbody>{requests.length ? requests.map((request) => <tr key={request._id}>
          <td><b>{request.customerName}</b></td>
          <td>{request.carMake} {request.carModel}<small>{request.carYear || 'Year not specified'}</small></td>
          <td><b>{request.productNeeded}</b></td>
          <td><a className="admin-contact-link" href={`tel:${request.phone}`}>{request.phone}</a><small>{request.email}</small></td>
          <td><select className={`admin-demand-select demand-${request.status.toLowerCase()}`} value={request.status} onChange={(event) => updateStatus(request, event.target.value)} aria-label={`Status for request from ${request.customerName}`}>{DEMAND_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></td>
          <td>{new Date(request.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
        </tr>) : <EmptyTable columns={6}>No product requests yet.</EmptyTable>}</tbody>
      </table></div>}
    </section>
  </div>
}

function UsersManager() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('All roles')

  const loadUsers = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/admin/users')
      setUsers(data.users)
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load user directory.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadUsers() }, [loadUsers])

  const filteredUsers = users.filter((user) =>
    (role === 'All roles' || user.role === role.toLowerCase()) &&
    [user.name, user.email, user.phone].some((value) => value?.toLowerCase().includes(query.toLowerCase())),
  )

  return <div className="admin-page-content">
    <PanelHeading eyebrow="CUSTOMER DIRECTORY" title="Users" description="Registered customer and administrator accounts. Passwords are never displayed." action={<button className="admin-refresh-button" onClick={loadUsers}>↻ <span>Refresh</span></button>} />
    <section className="admin-card admin-table-card"><div className="admin-card-heading admin-manager-toolbar"><div><span className="admin-eyebrow">REGISTERED ACCOUNTS</span><h2>{users.length} users</h2></div><div className="admin-table-tools"><label className="admin-search"><Icon name="search" size={17} /><input placeholder="Search name or email" value={query} onChange={(event) => setQuery(event.target.value)} /></label><select className="admin-role-filter" value={role} onChange={(event) => setRole(event.target.value)}><option>All roles</option><option value="customer">Customers</option><option value="admin">Admins</option></select></div></div>
      {loading ? <LoadingPanel /> : <div className="admin-table-scroll"><table className="admin-table">
        <thead><tr><th>USER</th><th>PHONE</th><th>ROLE</th><th>LOCATION</th><th>JOINED</th></tr></thead>
        <tbody>{filteredUsers.length ? filteredUsers.map((user) => <tr key={user._id}>
          <td><div className="admin-user-cell"><span>{user.name?.slice(0, 1).toUpperCase()}</span><div><b>{user.name}</b><small>{user.email}</small></div></div></td>
          <td>{user.phone || '—'}</td>
          <td><span className={`role-pill role-${user.role}`}>{user.role}</span></td>
          <td>{user.address?.city || '—'}</td>
          <td>{new Date(user.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
        </tr>) : <EmptyTable columns={5}>No users match those filters.</EmptyTable>}</tbody>
      </table></div>}
    </section>
  </div>
}

function Modal({ title, onClose, children, wide = false }) {
  return <div className="admin-modal-backdrop" onMouseDown={onClose}><section className={`admin-modal ${wide ? 'admin-modal-wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="admin-modal-title" onMouseDown={(event) => event.stopPropagation()}>
    <div className="admin-modal-header"><h2 id="admin-modal-title">{title}</h2><button className="admin-modal-x" onClick={onClose} aria-label="Close modal">×</button></div>
    {children}
  </section></div>
}

export default AdminPage

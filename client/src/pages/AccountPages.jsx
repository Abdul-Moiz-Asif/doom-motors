import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { formatPrice } from '../utils/formatPrice'

export function AdminPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (user?.role === 'admin') {
      api.get('/admin/stats').then(({ data }) => setStats(data)).catch(() => setError('Could not load admin overview.'))
    }
  }, [user])
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'admin') return <Navigate to="/account" replace />
  return <main className="page-container admin-page"><div className="page-title-block"><span className="eyebrow">DOOM MOTORS / ADMIN</span><h1>Good morning, <em>{user.name.split(' ')[0]}.</em></h1><p>Your business at a glance.</p></div>{error && <p className="form-error">{error}</p>}{stats && <><div className="admin-stat-grid"><article><span>Total revenue</span><b>{formatPrice(stats.totalRevenue)}</b></article><article><span>Total orders</span><b>{stats.totalOrders}</b></article><article><span>Customers</span><b>{stats.totalUsers}</b></article><article><span>Low stock items</span><b>{stats.lowStockProducts.length}</b></article></div><div className="admin-overview"><section className="account-panel"><span className="eyebrow">ORDERS BY STATUS</span><h2>Order overview</h2>{Object.entries(stats.ordersByStatus).map(([status, count]) => <div className="account-list-row" key={status}><b>{status}</b><span>{count}</span></div>)}</section><section className="account-panel"><span className="eyebrow">NEEDS A RESTOCK</span><h2>Low stock products</h2>{stats.lowStockProducts.map((product) => <div className="account-list-row" key={product._id}><span><b>{product.title}</b><small>{product.sku}</small></span><span>{product.stock} left</span></div>)}</section></div><div className="admin-latest account-panel"><span className="eyebrow">LATEST ACTIVITY</span><h2>Recent orders</h2>{stats.recentOrders.map((order) => <div className="account-list-row" key={order._id}><span><b>{order.orderNumber}</b><small>{order.customer.name} · {order.status}</small></span><b>{formatPrice(order.totalAmount)}</b></div>)}</div></>}</main>
}

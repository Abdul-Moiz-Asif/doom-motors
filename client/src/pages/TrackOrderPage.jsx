import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../api/axios'
import { formatPrice } from '../utils/formatPrice'

const timeline = ['Pending', 'Confirmed', 'Dispatched', 'Delivered']

export default function TrackOrderPage() {
  const [params] = useSearchParams()
  const [orderNumber, setOrderNumber] = useState(params.get('orderNumber') || '')
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const initial = params.get('orderNumber')
    if (initial) lookup(initial)
  // The initial query value is intentionally read only on mount.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function lookup(number) {
    if (!number.trim()) return setError('Enter your order number to continue.')
    setBusy(true)
    setError('')
    setOrder(null)
    try {
      const { data } = await api.get(`/orders/track/${encodeURIComponent(number.trim())}`)
      setOrder(data.order)
    } catch (requestError) {
      setError(requestError.response?.status === 404 ? 'We could not find an order with that number.' : 'Tracking is temporarily unavailable.')
    } finally {
      setBusy(false)
    }
  }

  const submit = (event) => {
    event.preventDefault()
    lookup(orderNumber)
  }

  return (
    <main className="page-container tracking-page">
      <div className="page-title-block"><span className="eyebrow">A LITTLE CLOSER TO THE DRIVE</span><h1>Track your <em>order.</em></h1><p>Enter the order number from your confirmation to see the latest update.</p></div>
      <form className="tracking-form" onSubmit={submit}><label htmlFor="order-number">ORDER NUMBER</label><div><input id="order-number" value={orderNumber} onChange={(event) => setOrderNumber(event.target.value)} placeholder="e.g. DM-2026-0001" /><button className="button button-dark" disabled={busy}>{busy ? 'Looking…' : 'Track order →'}</button></div></form>
      {error && <p className="form-error tracking-error">{error}</p>}
      {order && <section className="tracking-result"><div className="tracking-order-heading"><div><span className="eyebrow">ORDER {order.orderNumber}</span><h2>{order.status === 'Delivered' ? 'Delivered.' : `${order.status}.`}</h2><p>Shipping to {order.customer?.city}</p></div><span className={`status-pill status-${order.status?.toLowerCase()}`}>{order.status}</span></div><div className="order-timeline">{timeline.map((status, index) => {
        const currentIndex = timeline.indexOf(order.status)
        const complete = order.status === 'Cancelled' ? false : currentIndex >= index
        return <div key={status} className={`timeline-step ${complete ? 'complete' : ''}`}><span className="timeline-dot">{complete ? '✓' : ''}</span><div><b>{status}</b><small>{index === 0 ? 'Order received' : index === 1 ? 'Being prepared' : index === 2 ? 'On its way to you' : 'Enjoy the drive'}</small></div></div>
      })}{order.status === 'Cancelled' && <div className="timeline-cancelled"><b>Order cancelled</b><span>Please contact our team if you need help.</span></div>}</div><div className="tracked-items"><h3>Items in this order</h3>{order.items?.map((item, index) => <div key={item._id || index}><span>{item.title} × {item.quantity}</span><b>{formatPrice(item.price * item.quantity)}</b></div>)}</div>{order.invoiceUrl && <a className="button button-outline invoice-link" href={order.invoiceUrl} target="_blank" rel="noreferrer">Download invoice ↓</a>}</section>}
    </main>
  )
}

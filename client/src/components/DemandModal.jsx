import { useState } from 'react'
import api from '../api/axios'
import Icon from './Icons'

const initialForm = { customerName: '', phone: '', email: '', carMake: '', carModel: '', carYear: '', productNeeded: '' }

export default function DemandModal({ open, onClose }) {
  const [form, setForm] = useState(initialForm)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  if (!open) return null

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value })
  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      await api.post('/demand', form)
      setMessage('Thanks! Our team will source the product and contact you.')
      setForm(initialForm)
    } catch (error) {
      setMessage(error.response?.data?.message || 'Could not send your request. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="demand-title" onMouseDown={(event) => event.stopPropagation()}>
        <button className="modal-close icon-button" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        <span className="eyebrow">CAN'T FIND A PART?</span><h2 id="demand-title">Products on Demand</h2>
        <p>Tell us what you need and we’ll help source it.</p>
        <form className="form-grid" onSubmit={submit}>
          {Object.entries({ customerName: 'Your name', phone: 'Phone number', email: 'Email address', carMake: 'Car make', carModel: 'Car model', carYear: 'Car year', productNeeded: 'Product needed' }).map(([name, label]) => (
            <label key={name} className={name === 'productNeeded' ? 'span-2' : ''}>{label}<input required={name !== 'email' && name !== 'carYear'} name={name} value={form[name]} onChange={update} /></label>
          ))}
          <button className="button button-blue span-2" disabled={busy}>{busy ? 'Sending...' : 'Submit request'}</button>
        </form>
        {message && <p className="form-message" role="status">{message}</p>}
      </section>
    </div>
  )
}

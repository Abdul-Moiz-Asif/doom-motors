import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function AuthForm({ mode }) {
  const registering = mode === 'register'
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/account'} replace />

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const activeUser = registering ? await register(form) : await login({ email: form.email, password: form.password })
      navigate(activeUser.role === 'admin' ? '/admin' : '/account')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'We couldn’t complete that request. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-visual"><span className="eyebrow eyebrow-light">DOOM MOTORS / PAKISTAN</span><h1>Good gear.<br /><em>Better journeys.</em></h1><p>Parts and accessories for the road you’re on.</p><span className="auth-visual-mark">DM™</span></section>
      <section className="auth-form-wrap"><div className="auth-form-card"><span className="eyebrow">{registering ? 'JOIN THE DOOM MOTORS GARAGE' : 'WELCOME BACK'}</span><h2>{registering ? 'Create your account.' : 'Sign in to your account.'}</h2><p>{registering ? 'A better drive starts here.' : 'Your garage, orders and wishlist in one place.'}</p>
        <form onSubmit={submit} className="form-grid">{registering && <label className="span-2">Full name<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} autoComplete="name" /></label>}<label className="span-2">Email address<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} autoComplete="email" /></label>{registering && <label className="span-2">Phone number<input required type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} autoComplete="tel" /></label>}<label className="span-2">Password<input required type="password" minLength={registering ? 6 : undefined} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} autoComplete={registering ? 'new-password' : 'current-password'} /></label>{error && <p className="form-error span-2">{error}</p>}<button className="button button-yellow button-block span-2" disabled={busy}>{busy ? 'Please wait…' : registering ? 'Create account →' : 'Sign in →'}</button></form>
        <p className="auth-swap">{registering ? 'Already have an account?' : 'New to Doom Motors?'} <Link to={registering ? '/login' : '/register'}>{registering ? 'Sign in' : 'Create an account'}</Link></p>
      </div></section>
    </main>
  )
}

export function LoginPage() { return <AuthForm mode="login" /> }
export function RegisterPage() { return <AuthForm mode="register" /> }

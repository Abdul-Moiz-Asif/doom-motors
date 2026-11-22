import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import Icon from './Icons'

export default function Header({ onMenu }) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const { user } = useAuth()
  const { cartCount } = useCart()
  const navigate = useNavigate()

  const submitSearch = (event) => {
    event.preventDefault()
    if (search.trim()) navigate(`/products?search=${encodeURIComponent(search.trim())}`)
    setSearchOpen(false)
  }

  return (
    <>
      <div className="help-bar"><span>Need Help? Call <a href="tel:03392142111">0339-2142111</a></span><span className="help-hours">Sales & support · 10am–9pm</span></div>
      <header className="site-header">
        <div className="header-inner">
          <button className="icon-button menu-button" onClick={onMenu} aria-label="Open categories"><Icon name="menu" /></button>
          <Link className="brand-pill" to="/" aria-label="Doom Motors home"><span>DOOMMOTORS</span><b>.PK</b></Link>
          <nav className="desktop-nav">
            <Link to="/products">Shop</Link><Link to="/ppf">PPF Studio</Link><Link to="/stores">Our Stores</Link>
          </nav>
          <div className="header-actions">
            <button className="icon-button search-toggle" aria-label="Search" onClick={() => setSearchOpen((value) => !value)}><Icon name="search" /></button>
            <Link className="icon-button account-shortcut" to={user ? (user.role === 'admin' ? '/admin' : '/account') : '/login'} aria-label={user ? 'Your account' : 'Sign in'}><Icon name="user" /></Link>
            <Link className="icon-button cart-shortcut" to="/cart" aria-label={`Cart with ${cartCount} items`}><Icon name="bag" />{cartCount > 0 && <span className="count-badge">{cartCount}</span>}</Link>
          </div>
        </div>
        {searchOpen && <form className="header-search-form" onSubmit={submitSearch}><Icon name="search" size={19} /><input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products, parts and accessories..." /><button className="button button-dark">Search</button></form>}
      </header>
    </>
  )
}

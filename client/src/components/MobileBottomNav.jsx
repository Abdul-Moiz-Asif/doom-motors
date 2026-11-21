import { Link, useLocation } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import Icon from './Icons'

export default function MobileBottomNav({ onMenu }) {
  const { cartCount } = useCart()
  const location = useLocation()
  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      <Link to="/" className={location.pathname === '/' ? 'active' : ''}><Icon name="home" size={20} /><span>Home</span></Link>
      <button onClick={onMenu}><Icon name="menu" size={20} /><span>Category</span></button>
      <Link to="/category/SALE%20%F0%9F%94%A5" className="mobile-sale"><span>SALE</span></Link>
      <Link to="/cart" className="mobile-cart"><span className="mobile-nav-icon"><Icon name="bag" size={20} />{cartCount > 0 && <i>{cartCount}</i>}</span><span>Cart</span></Link>
      <Link to="/account"><Icon name="user" size={20} /><span>Account</span></Link>
    </nav>
  )
}

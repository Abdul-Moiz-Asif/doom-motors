import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icons'
import { CATEGORIES } from '../config/categories'

export default function CategoryDrawer({ open, onClose }) {
  const [search, setSearch] = useState('')
  const categories = useMemo(
    () => CATEGORIES.filter((category) => category.toLowerCase().includes(search.toLowerCase())),
    [search],
  )

  return (
    <div className={`drawer-backdrop ${open ? 'is-open' : ''}`} onMouseDown={onClose}>
      <aside className="category-drawer" onMouseDown={(event) => event.stopPropagation()} aria-hidden={!open}>
        <div className="drawer-heading">
          <strong>SHOP CATEGORIES</strong>
          <button className="icon-button" onClick={onClose} aria-label="Close categories"><Icon name="close" /></button>
        </div>
        <label className="drawer-search">
          <Icon name="search" size={18} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search categories" />
        </label>
        <nav className="category-links">
          {categories.map((category) => (
            <Link key={category} to={`/category/${encodeURIComponent(category)}`} onClick={onClose}>
              <span>{category === 'SALE 🔥' ? 'SALE' : category}</span>
              {category === 'SALE 🔥' && <span className="sale-pill">HOT</span>}
              <span className="category-chevron">›</span>
            </Link>
          ))}
          {!categories.length && <p className="muted">No matching categories.</p>}
        </nav>
        <Link className="drawer-store-link" to="/stores" onClick={onClose}>Find your nearest Doom Motors store <Icon name="arrow" size={17} /></Link>
      </aside>
    </div>
  )
}

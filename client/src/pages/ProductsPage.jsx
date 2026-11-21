import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import api from '../api/axios'
import ProductCard from '../components/ProductCard'
import Icon from '../components/Icons'
import { CATEGORIES } from '../config/categories'

export default function ProductsPage() {
  const { categoryName } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [carOptions, setCarOptions] = useState({ makes: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [view, setView] = useState('two')
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '')
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '')
  const [make, setMake] = useState(searchParams.get('make') || '')
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest')

  useEffect(() => {
    api.get('/products/car-options').then(({ data }) => setCarOptions(data)).catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    setError('')
    const params = Object.fromEntries(searchParams.entries())
    if (categoryName) params.category = searchParams.get('category') || decodeURIComponent(categoryName)
    const abort = new AbortController()
    api.get('/products', { params, signal: abort.signal })
      .then(({ data }) => {
        setProducts(data.products)
        setPagination(data.pagination)
      })
      .catch((requestError) => {
        if (requestError.name !== 'CanceledError') setError('We couldn’t load products right now. Please try again.')
      })
      .finally(() => setLoading(false))
    return () => abort.abort()
  }, [searchParams, categoryName])

  const applyFilters = (event) => {
    event.preventDefault()
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries({ minPrice, maxPrice, make, sort, page: '1' })) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setSearchParams(next)
    setFiltersOpen(false)
  }

  const activeCategory = searchParams.get('category') || categoryName
  const pageTitle = activeCategory ? decodeURIComponent(activeCategory).replace(' 🔥', '') : searchParams.get('search') ? `Search: ${searchParams.get('search')}` : 'ALL CAR ACCESSORIES'
  const guideHeading = (categoryName || '').toLowerCase().includes('lighting') ? 'Halogen vs LED backlights: what’s right for your car?' : `The Doom Motors guide to ${pageTitle.toLowerCase()}`

  return (
    <main className="catalog-page">
      <section className="catalog-banner"><div className="page-container catalog-banner-inner"><span className="eyebrow">SHOP THE DOOM MOTORS COLLECTION</span><h1>{pageTitle}</h1><p>Thoughtful upgrades for the drive you make every day.</p><div className="breadcrumb"><Link to="/">Home</Link><span>/</span><span>{pageTitle}</span></div></div></section>
      <div className="page-container catalog-layout">
        <aside className={`filter-panel ${filtersOpen ? 'filter-panel-open' : ''}`}>
          <div className="filter-heading"><h3>Filter by</h3><button className="icon-button mobile-only" onClick={() => setFiltersOpen(false)} aria-label="Close filters"><Icon name="close" /></button></div>
          <form onSubmit={applyFilters}>
            <label className="filter-label">Price range</label>
            <div className="price-inputs"><input aria-label="Minimum price" type="number" min="0" placeholder="Min Rs." value={minPrice} onChange={(event) => setMinPrice(event.target.value)} /><input aria-label="Maximum price" type="number" min="0" placeholder="Max Rs." value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} /></div>
            <label className="filter-label" htmlFor="filter-make">Car make</label>
            <select id="filter-make" value={make} onChange={(event) => setMake(event.target.value)}><option value="">All makes</option>{carOptions.makes?.map((value) => <option key={value}>{value}</option>)}</select>
            <label className="filter-label" htmlFor="filter-category">Category</label>
            <select id="filter-category" value={searchParams.get('category') || (categoryName ? decodeURIComponent(categoryName) : '')} onChange={(event) => setSearchParams((previous) => { const next = new URLSearchParams(previous); if (event.target.value) next.set('category', event.target.value); else next.delete('category'); return next })}><option value="">All categories</option>{CATEGORIES.map((value) => <option key={value} value={value}>{value}</option>)}</select>
            <button className="button button-dark filter-apply">Apply filters</button>
            <button className="filter-clear" type="button" onClick={() => { setMinPrice(''); setMaxPrice(''); setMake(''); setSearchParams({}) }}>Clear all filters</button>
          </form>
        </aside>
        <section className="catalog-results">
          <div className="catalog-toolbar">
            <div className="results-count"><b>{pagination.total}</b> products <span>·</span> Curated for your drive</div>
            <button className="button button-outline filter-trigger" onClick={() => setFiltersOpen(true)}>Filter <Icon name="menu" size={16} /></button>
            <div className="view-switcher" aria-label="Product view">
              <button onClick={() => setView('list')} className={view === 'list' ? 'selected' : ''} aria-label="List view">☰</button>
              <button onClick={() => setView('one')} className={view === 'one' ? 'selected' : ''} aria-label="One column">▤</button>
              <button onClick={() => setView('two')} className={view === 'two' ? 'selected' : ''} aria-label="Two columns">▦</button>
            </div>
            <label className="sort-control"><span>Sort by</span><select value={sort} onChange={(event) => { setSort(event.target.value); setSearchParams((previous) => { const next = new URLSearchParams(previous); next.set('sort', event.target.value); next.set('page', '1'); return next }) }}><option value="newest">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select></label>
          </div>
          {loading ? <div className="loading-line">Loading products…</div> : error ? <div className="empty-state"><p>{error}</p><button className="button button-dark" onClick={() => setSearchParams(new URLSearchParams(searchParams))}>Try again</button></div> : products.length ? (
            <div className={`product-grid catalog-product-grid view-${view}`}>{products.map((product) => <ProductCard key={product._id} product={product} view={view === 'list' ? 'list' : 'grid'} />)}</div>
          ) : <div className="empty-state"><span>Nothing in the garage just yet.</span><p>Try adjusting your filters or browse the full collection.</p><Link className="button button-dark" to="/products">Shop all products</Link></div>}
          {pagination.pages > 1 && <div className="pagination"><button disabled={pagination.page <= 1} onClick={() => setSearchParams((previous) => { const next = new URLSearchParams(previous); next.set('page', String(pagination.page - 1)); return next })}>← Previous</button><span>Page {pagination.page} of {pagination.pages}</span><button disabled={pagination.page >= pagination.pages} onClick={() => setSearchParams((previous) => { const next = new URLSearchParams(previous); next.set('page', String(pagination.page + 1)); return next })}>Next →</button></div>}
        </section>
      </div>
      <section className="buying-guide page-container"><span className="eyebrow">THE DOOM MOTORS BUYING GUIDE</span><h2>{guideHeading}</h2><p>Choosing the right automotive accessories means balancing visibility, durability, and a reliable fit. Our selection is curated for local road conditions and designed to help you upgrade with confidence. Check your vehicle compatibility before ordering, and reach out to our team if you need help finding the right match.</p><Link className="text-link" to="/stores">Talk to a Doom Motors specialist <Icon name="arrow" size={17} /></Link></section>
    </main>
  )
}

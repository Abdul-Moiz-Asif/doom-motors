import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import ProductCard from '../components/ProductCard'
import Icon from '../components/Icons'
import { CATEGORIES } from '../config/categories'

const categoryIcons = ['✦', '◉', '◈', '▧', '✧', '⌁', '▣', '◇', '↗', '⊞', '◌', '✺', '⌘']
const heroImage = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=2000&q=85'

export default function HomePage() {
  const [carOptions, setCarOptions] = useState({ makes: [], models: [], yearRanges: [] })
  const [make, setMake] = useState('')
  const [model, setModel] = useState('')
  const [year, setYear] = useState('')
  const [featured, setFeatured] = useState([])
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([api.get('/products/car-options'), api.get('/products', { params: { featured: true, limit: 8 } })])
      .then(([cars, products]) => {
        setCarOptions(cars.data)
        setFeatured(products.data.products)
      })
      .catch(() => setError('Our catalog is temporarily unavailable. Please try again soon.'))
  }, [])

  const models = useMemo(
    () => carOptions.models.filter((car) => car.make === make).map((car) => car.model),
    [carOptions.models, make],
  )
  const years = useMemo(() => {
    const range = carOptions.yearRanges.find((car) => car.make === make && car.model === model)
    if (!range) return []
    return Array.from({ length: range.yearTo - range.yearFrom + 1 }, (_, index) => range.yearFrom + index)
  }, [carOptions.yearRanges, make, model])

  const shopByCar = (event) => {
    event.preventDefault()
    if (make && model && year) navigate(`/products?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}&year=${year}`)
  }

  return (
    <main>
      <section className="hero-section">
        <img className="hero-photo" src={heroImage} alt="Premium automotive accessories and detailing" />
        <div className="hero-shade" />
        <div className="hero-copy">
          <span className="eyebrow eyebrow-light">PAKISTAN'S AUTOMOTIVE DESTINATION</span>
          <h1>Make every<br /><em>drive</em> yours.</h1>
          <p>Find the right parts, upgrades and care for the car you love.</p>
          <Link className="button button-yellow" to="/products">Shop all accessories <Icon name="arrow" size={18} /></Link>
        </div>
        <div className="hero-index"><b>01</b><span /> BUILT FOR EVERY JOURNEY</div>
      </section>

      <section className="fitment-section page-container">
        <div className="section-heading fitment-heading"><div><span className="eyebrow">A PERFECT FIT STARTS HERE</span><h2>Shop By <em>My Car</em></h2></div><p>Tell us what you drive.<br />We’ll find the parts that fit.</p></div>
        <form className="fitment-form" onSubmit={shopByCar}>
          <label><span>01 / MAKE</span><select value={make} onChange={(event) => { setMake(event.target.value); setModel(''); setYear('') }} required><option value="">Select make</option>{carOptions.makes.map((carMake) => <option key={carMake}>{carMake}</option>)}</select></label>
          <label><span>02 / MODEL</span><select value={model} onChange={(event) => { setModel(event.target.value); setYear('') }} disabled={!make} required><option value="">Select model</option>{models.map((carModel) => <option key={carModel}>{carModel}</option>)}</select></label>
          <label><span>03 / YEAR</span><select value={year} onChange={(event) => setYear(event.target.value)} disabled={!model} required><option value="">Select year</option>{years.map((carYear) => <option key={carYear}>{carYear}</option>)}</select></label>
          <button className="button button-dark" disabled={!make || !model || !year}>Find my parts <Icon name="arrow" size={18} /></button>
        </form>
        {error && <p className="inline-error">{error}</p>}
      </section>

      <section className="quick-filters page-container">
        <div className="quick-filter-intro"><span className="eyebrow">SHOP YOUR WAY</span><h2>Find your next<br />upgrade.</h2></div>
        <Link to="/products?maxPrice=1500" className="quick-filter"><b>01</b><span>Under Rs. 1,500</span><i>↗</i></Link>
        <Link to="/products?onSale=true" className="quick-filter"><b>02</b><span>On Sale</span><i>↗</i></Link>
        <Link to="/category/LED%20%26%20Lighting" className="quick-filter"><b>03</b><span>LED & Lighting</span><i>↗</i></Link>
        <Link to="/ppf" className="quick-filter"><b>04</b><span>PPF Studios</span><i>↗</i></Link>
      </section>

      <section className="category-section page-container">
        <div className="section-heading"><div><span className="eyebrow">CURATED FOR YOUR CAR</span><h2>Explore <em>categories</em></h2></div><Link className="text-link" to="/products">View all products <Icon name="arrow" size={17} /></Link></div>
        <div className="category-grid">
          {CATEGORIES.map((category, index) => (
            <Link to={`/category/${encodeURIComponent(category)}`} className={`category-tile ${index === 0 ? 'category-tile-sale' : ''}`} key={category}>
              <span className="category-tile-icon">{categoryIcons[index]}</span><span>{category === 'SALE 🔥' ? 'SALE' : category}</span><b>↗</b>
            </Link>
          ))}
        </div>
      </section>

      <section className="featured-section">
        <div className="page-container">
          <div className="section-heading"><div><span className="eyebrow">THE DOOM MOTORS EDIT</span><h2>Customer <em>favourites</em></h2></div><Link className="text-link" to="/products?featured=true">Shop the edit <Icon name="arrow" size={17} /></Link></div>
          {error ? <p className="muted">{error}</p> : featured.length ? <div className="product-grid">{featured.map((product) => <ProductCard key={product._id} product={product} />)}</div> : <div className="loading-line">Discovering our latest picks…</div>}
        </div>
      </section>

      <section className="trust-strip home-trust"><div className="trust-mark">DM<span>™</span></div><p><strong>Good gear. Better journeys.</strong><br />Trusted by drivers all across Pakistan.</p><div className="trust-rating"><b>4.7 <span>★</span></b><small>20,458 verified reviews</small></div></section>
    </main>
  )
}

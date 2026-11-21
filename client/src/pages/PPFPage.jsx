import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import { formatPrice } from '../utils/formatPrice'
import Icon from '../components/Icons'

const expectations = [
  ['01', 'Full car in 1 day', 'Expert technicians keep you moving with efficient, careful installation.'],
  ['02', 'Full-body coverage', 'Seamless TPU film coverage protects the paint you want to keep pristine.'],
  ['03', 'Gloss finish', 'Choose a deep gloss, stealth matte, or colour-changing finish.'],
  ['04', 'Aftercare included', 'Your studio checks in after 10 days to make sure everything settles perfectly.'],
]

export default function PPFPage() {
  const [branches, setBranches] = useState([])
  const [packages, setPackages] = useState([])
  const [tier, setTier] = useState('')
  const [packageError, setPackageError] = useState('')

  useEffect(() => {
    Promise.all([api.get('/branches'), api.get('/ppf')])
      .then(([branchResponse, packageResponse]) => {
        setBranches(branchResponse.data.branches)
        setPackages(packageResponse.data.packages)
      })
      .catch(() => setPackageError('Studio and package details are temporarily unavailable.'))
  }, [])

  const tiers = [...new Set(packages.map((item) => item.vehicleTier))]
  const shownPackages = packages.filter((item) => !tier || item.vehicleTier === tier)

  return (
    <main>
      <section className="ppf-hero"><div className="page-container ppf-hero-inner"><span className="eyebrow eyebrow-light">PAINT PROTECTION, PERFECTED</span><h1>Keep the new-car<br /><em>feeling.</em></h1><p>Premium paint protection film, professionally installed by Doom Motors specialists.</p><Link className="button button-yellow" to="/stores">Find a PPF studio <Icon name="arrow" size={18} /></Link><span className="ppf-hero-note">PROTECT WHAT MOVES YOU</span></div></section>
      <section className="page-container ppf-branches-section">
        <div className="section-heading"><div><span className="eyebrow">MORE THAN A WRAP</span><h2>One team. Two ways<br />to <em>upgrade.</em></h2></div><p>From the finishing touches to full-body protection, our people know what your car needs.</p></div>
        <div className="branch-type-grid">
          <article className="branch-type-card branch-accessories"><span className="eyebrow">THE DOOM MOTORS NETWORK</span><h3>Car Accessories &<br />Modification Stores</h3><p>Explore trusted upgrades, lighting, interior essentials and expert advice at a Doom Motors location near you.</p><Link to="/stores">Find a store <Icon name="arrow" size={16} /></Link></article>
          <article className="branch-type-card branch-ppf"><span className="eyebrow eyebrow-light">SPECIALIST CARE</span><h3>PPF & Detailing<br />Studios</h3><p>Purpose-built studios for paint protection film, detailing and finish transformations done right.</p><Link to="/stores">Find a studio <Icon name="arrow" size={16} /></Link></article>
        </div>
        {branches.length > 0 && <p className="studio-count"><Icon name="pin" size={16} /> {branches.length} Doom Motors locations across Pakistan</p>}
      </section>
      <section className="expectations-section"><div className="page-container"><div className="section-heading"><div><span className="eyebrow">THE DOOM MOTORS STANDARD</span><h2>PPF at DoomMotors.PK<br /><em>— what to expect</em></h2></div></div><div className="expectation-grid">{expectations.map(([number, title, description]) => <article key={number}><span>{number}</span><h3>{title}</h3><p>{description}</p></article>)}</div></div></section>
      <section className="ppf-pricing-section page-container" id="pricing">
        <div className="section-heading"><div><span className="eyebrow">TRANSPARENT PRICING</span><h2>PPF Price <em>Lookup</em></h2></div><label className="tier-select"><span>Vehicle tier</span><select value={tier} onChange={(event) => setTier(event.target.value)}><option value="">All vehicle tiers</option>{tiers.map((value) => <option key={value}>{value}</option>)}</select></label></div>
        {packageError && <p className="inline-error">{packageError}</p>}
        {packages.length ? <div className="ppf-price-grid">{shownPackages.map((item) => <article key={item._id}><span className="eyebrow">{item.vehicleTier}</span><h3>{item.filmType}</h3><div className="package-price">From <b>{formatPrice(item.price)}</b></div><p>{item.warrantyYears}-year warranty</p><ul>{item.features?.map((feature) => <li key={feature}>✓ {feature}</li>)}</ul><Link to="/stores" className="button button-dark">Book a consultation</Link></article>)}</div> : !packageError && <div className="loading-line">Loading PPF packages…</div>}
      </section>
      <section className="in-store-banner page-container"><div><span className="eyebrow">VISIT US IN PERSON</span><h2>Products you’ll find<br />in-store.</h2><p>Explore the collection with advice from people who love cars as much as you do.</p><div className="product-chips"><Link to="/category/LED%20%26%20Lighting">Lighting</Link><Link to="/category/INTERIOR">Interior</Link><Link to="/category/CAR%20CARE">Car care</Link><Link to="/category/MODIFICATIONS">Modifications</Link><Link to="/category/WHEEL">Wheels</Link></div></div><Link className="button button-yellow" to="/stores">Find a Doom Motors store <Icon name="arrow" size={17} /></Link></section>
    </main>
  )
}

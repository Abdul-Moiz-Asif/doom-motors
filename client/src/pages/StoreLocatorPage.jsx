import { useEffect, useMemo, useState } from 'react'
import api from '../api/axios'
import Icon from '../components/Icons'

const cityList = ['All cities', 'Lahore', 'Rawalpindi', 'Faisalabad', 'Multan', 'Sialkot']
const typeList = ['All', 'Accessories', 'PPF & Detailing']

export default function StoreLocatorPage() {
  const [branches, setBranches] = useState([])
  const [city, setCity] = useState('All cities')
  const [type, setType] = useState('All')
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/branches')
      .then(({ data }) => setBranches(data.branches))
      .catch(() => setError('We couldn’t load branch locations. Please try again later.'))
  }, [])

  const visibleBranches = useMemo(() => branches.filter((branch) =>
    (city === 'All cities' || branch.city === city) && (type === 'All' || branch.type === type),
  ), [branches, city, type])

  return (
    <main className="stores-page">
      <section className="stores-hero"><div className="page-container"><span className="eyebrow eyebrow-light">HERE WHEN YOU NEED US</span><h1>Come by.<br /><em>We know cars.</em></h1><p>Find your nearest Doom Motors store or specialist PPF studio.</p><div className="stores-hero-meta"><span><Icon name="pin" size={17} /> 8 locations</span><span>Open 10:00 AM – 9:00 PM, all week</span></div></div></section>
      <section className="page-container store-finder">
        <div className="store-filters"><div className="city-tabs" aria-label="Filter by city">{cityList.map((value) => <button key={value} onClick={() => setCity(value)} className={city === value ? 'selected' : ''}>{value}</button>)}</div><div className="branch-type-tabs" aria-label="Filter by branch type">{typeList.map((value) => <button key={value} onClick={() => setType(value)} className={type === value ? 'selected' : ''}>{value}</button>)}</div></div>
        {error ? <div className="empty-state"><p>{error}</p></div> : visibleBranches.length ? <div className="branch-card-grid">{visibleBranches.map((branch) => <article className="store-card" key={branch._id}>
          <div className="store-card-photo" style={{ backgroundImage: `linear-gradient(180deg, transparent, rgba(17,17,17,.42)), url("${branch.image || 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80'}")` }}><span>{branch.city}</span><span className={branch.type === 'Accessories' ? 'type-tag accessory-tag' : 'type-tag ppf-tag'}>{branch.type}</span></div>
          <div className="store-card-body"><h2>{branch.name}</h2><p className="store-address"><Icon name="pin" size={17} />{branch.address}</p><p className="store-hours">● {branch.hours || 'Open 10:00 AM – 9:00 PM, all week'}</p><div className="direct-line"><span>DIRECT LINE</span><div>{branch.phones?.slice(0, 2).map((phone) => <a key={phone} href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a>)}</div></div><div className="store-actions"><a className="button button-outline" href={branch.mapUrl || `https://maps.google.com/?q=${encodeURIComponent(`${branch.address}, ${branch.city}`)}`} target="_blank" rel="noreferrer">Directions <Icon name="arrow" size={15} /></a><a className="button button-dark" href={`tel:${branch.phones?.[0]?.replace(/[^\d+]/g, '') || ''}`}>Call branch</a><a className="button button-whatsapp" href={`https://wa.me/${(branch.whatsapp || branch.phones?.[0] || '').replace(/\D/g, '')}`} target="_blank" rel="noreferrer">WhatsApp</a></div></div>
        </article>)}</div> : <div className="empty-state"><h2>No locations found</h2><p>Try selecting a different city or branch type.</p><button className="button button-dark" onClick={() => { setCity('All cities'); setType('All') }}>Show all locations</button></div>}
      </section>
    </main>
  )
}

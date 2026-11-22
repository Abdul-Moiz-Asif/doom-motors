import { useState } from 'react'
import { Link } from 'react-router-dom'
import DemandModal from './DemandModal'

const currentYear = new Date().getFullYear()
const footerLinks = [
  ['Store Locator', '/stores'],
  ['PPF Prices', '/ppf'],
  ['Car Make Model Variant', '/products'],
  ['Track Shipment', '/track'],
  ['Blogs', '/products'],
  ['FAQ & Help Center', '/track'],
  ['Cancellation Policy', '/track'],
  ['Refunds and Exchanges', '/track'],
  ['Corporate Orders', '/track'],
]

export default function Footer() {
  const [demandOpen, setDemandOpen] = useState(false)
  return (
    <>
      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-contact">
            <Link className="footer-brand" to="/">DOOMMOTORS<span>.PK</span></Link>
            <p>Drive better. Upgrade every journey.</p>
            <a href="mailto:malikmuizz@gmail.com">malikmuizz@gmail.com</a>
            <a href="tel:03392142111">0339-2142111</a>
            <div className="social-links"><a href="https://instagram.com" aria-label="Instagram">ig</a><a href="https://facebook.com" aria-label="Facebook">f</a><a href="https://wa.me/923392142111" aria-label="WhatsApp">wa</a></div>
            <button className="button button-blue demand-cta" onClick={() => setDemandOpen(true)}>Products on Demand <span>→</span></button>
          </div>
          <div className="footer-link-area">
            <h3>HELP & INFORMATION</h3>
            <div className="footer-links">
              {footerLinks.map(([label, url]) => <Link key={label} to={url}>{label}</Link>)}
            </div>
          </div>
        </div>
        <div className="trust-strip footer-trust"><strong>4.7 <span>★</span></strong><p>Customers rate us <b>4.7/5</b> based on <b>20,458 reviews</b></p></div>
        <div className="footer-bottom"><span>© {currentYear} Doom Motors Pakistan</span><span>Built for the road ahead.</span></div>
      </footer>
      <DemandModal open={demandOpen} onClose={() => setDemandOpen(false)} />
    </>
  )
}

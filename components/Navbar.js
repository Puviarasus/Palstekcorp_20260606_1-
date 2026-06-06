import { useState } from 'react'
import Link from 'next/link'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  return (
    <nav style={{background:'#fff',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'1rem 4rem',position:'sticky',top:0,zIndex:100,borderBottom:'1px solid #dde5f0',boxShadow:'0 1px 0 #dde5f0'}}>
      <Link href="/" style={{display:'flex',alignItems:'center',gap:12}}>
        <div style={{width:36,height:36,background:'#9b2335',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 4px 12px rgba(155,35,53,0.3)'}}>
          <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3,10 8,5 12,10 17,5"/><line x1="3" y1="15" x2="17" y2="15"/>
          </svg>
        </div>
        <span style={{fontFamily:"'Outfit',sans-serif",fontSize:'1.2rem',fontWeight:700,color:'#0b1e3d',letterSpacing:'-0.01em'}}>
          Palstek<span style={{color:'#9b2335'}}>Corp</span>
        </span>
      </Link>
      <div style={{display:'flex',gap:'2.2rem'}} className="nav-links">
        {['Services','About','Process','Contact'].map(item => (
          <a key={item} href={`#${item.toLowerCase()}`} style={{color:'#4a5e7a',fontSize:'0.88rem',fontWeight:500}}>{item}</a>
        ))}
      </div>
      <a href="#contact" style={{background:'#9b2335',color:'#fff',fontSize:'0.85rem',fontWeight:600,padding:'0.62rem 1.4rem',borderRadius:6,boxShadow:'0 4px 14px rgba(155,35,53,0.3)'}}>
        Get a Free Consult
      </a>
    </nav>
  )
}

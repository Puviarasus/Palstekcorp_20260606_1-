import Navbar from '../components/Navbar'
import { useState } from 'react'
import Image from 'next/image'

const services = [
  { icon: 'ti-bulb', title: 'IT Consulting & Strategy', desc: 'Technology roadmaps, CIO advisory, and IT governance frameworks aligned to your business objectives and long-term goals.' },
  { icon: 'ti-shield-check', title: 'Cybersecurity', desc: 'Threat assessments, compliance readiness (SOC 2, HIPAA, ISO 27001), and continuous security monitoring to protect your business.' },
  { icon: 'ti-headset', title: 'Managed IT Support', desc: '24/7 helpdesk, proactive monitoring, and SLA-backed managed services to keep your operations running without disruption.' },
  { icon: 'ti-code', title: 'Software & Dev Services', desc: 'Custom application development, system integrations, and modernization of legacy platforms built to scale with your business.' },
  { icon: 'ti-cloud', title: 'Cloud & Infrastructure', desc: 'Cloud migration, hybrid architecture design, and infrastructure optimization for maximum performance and cost efficiency.' },
]

const testimonials = [
  { initials:'JR', name:'James Rowan', role:'CTO, Castlepoint', text:'Palstek overhauled our entire cloud setup in under 60 days. The savings were immediate and the transition was seamless.' },
  { initials:'SP', name:'Sandra Park', role:'VP IT, Altis Health', text:'Our security audit went from a source of dread to a point of pride. Palstek got us compliant and gave our clients real confidence.' },
  { initials:'MO', name:'Marcus Ortiz', role:'COO, Zentra Capital', text:"I've worked with big consultancies and boutique firms. Palstek gives you the best of both — senior expertise with real responsiveness." },
  { initials:'AL', name:'Angela Lewis', role:'Director of Ops, Bravo Logistics', text:"The custom software they built replaced three separate tools. It's faster, fits our workflow perfectly, and the team was a pleasure." },
]

const steps = [
  { n:'01', title:'Discovery', desc:'We audit your current state, understand your goals, and identify the highest-leverage opportunities.' },
  { n:'02', title:'Strategy', desc:'A prioritized roadmap with clear milestones, timelines, and measurable success criteria.' },
  { n:'03', title:'Execution', desc:'Hands-on delivery alongside your team, with weekly reporting and full transparency.' },
  { n:'04', title:'Optimization', desc:'Post-project reviews, performance tuning, and ongoing support to lock in results.' },
]

const s = {
  btn: { background:'#9b2335',color:'#fff',padding:'0.9rem 2rem',borderRadius:6,fontSize:'0.92rem',fontWeight:600,border:'none',cursor:'pointer',display:'inline-flex',alignItems:'center',gap:8,boxShadow:'0 4px 16px rgba(21,88,214,0.3)' },
  btnOut: { background:'#fff',color:'#0b1e3d',padding:'0.88rem 1.8rem',borderRadius:6,fontSize:'0.9rem',fontWeight:600,border:'1.5px solid #e8d0d4',cursor:'pointer',display:'inline-flex',alignItems:'center',gap:8 },
  card: { background:'#fff',border:'1px solid #e8d0d4',borderRadius:12,padding:'2rem',transition:'all 0.25s' },
  sec: { padding:'6rem 4rem' },
  eye: { fontSize:'0.7rem',fontWeight:600,letterSpacing:'0.18em',textTransform:'uppercase',color:'#9b2335',marginBottom:'0.8rem',display:'flex',alignItems:'center',gap:8 },
  h2: { fontFamily:"'DM Serif Display',serif",fontSize:'2.6rem',color:'#0b1e3d',lineHeight:1.15,marginBottom:'1rem',fontWeight:400 },
  sub: { color:'#4a5e7a',fontSize:'0.95rem',lineHeight:1.85,maxWidth:520,fontWeight:300,marginBottom:'3rem' },
}

export default function Home() {
  const [form, setForm] = useState({ first_name:'', last_name:'', email:'', company:'', service:'', message:'' })
  const [status, setStatus] = useState('')
  const [sending, setSending] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setSending(true)
    setStatus('')
    const data = new FormData()
    Object.entries(form).forEach(([k,v]) => data.append(k, v))
    data.append('access_key', 'YOUR_WEB3FORMS_ACCESS_KEY')
    data.append('subject', 'New enquiry from Palstek Corp website')
    data.append('from_name', 'Palstek Corp Website')
    try {
      const res = await fetch('https://api.web3forms.com/submit', { method:'POST', body:data })
      const json = await res.json()
      setStatus(json.success ? 'success' : 'error')
    } catch { setStatus('error') }
    setSending(false)
  }

  return (
    <>
      <Navbar />

      {/* HERO */}
      <section style={{background:'#fff',padding:'0',display:'grid',gridTemplateColumns:'1fr 1fr',minHeight:'88vh',borderBottom:'1px solid #dde5f0'}}>
        <div style={{padding:'6rem 4rem',display:'flex',flexDirection:'column',justifyContent:'center'}}>
          <div style={{...s.eye}}>
            <span style={{display:'block',width:20,height:2,background:'#9b2335',borderRadius:2}}></span>
            IT Consulting & Technology Solutions
          </div>
          <h1 style={{fontFamily:"'DM Serif Display',serif",fontSize:'4rem',lineHeight:1.06,color:'#0b1e3d',fontWeight:400,marginBottom:'1.5rem'}}>
            Technology that <em style={{color:'#1558d6',fontStyle:'italic'}}>works</em><br/>for your business
          </h1>
          <p style={{color:'#4a5e7a',fontSize:'1rem',lineHeight:1.85,marginBottom:'2.5rem',fontWeight:300,maxWidth:480}}>
            Palstek Corp delivers end-to-end IT consulting, cybersecurity, cloud infrastructure, and managed support — so your team can focus on what matters most.
          </p>
          <div style={{display:'flex',gap:'1.2rem',flexWrap:'wrap'}}>
            <a href="#contact" style={{...s.btn, textDecoration:'none'}}>
              <i className="ti ti-calendar" aria-hidden="true"></i> Schedule a Consultation
            </a>
            <a href="#services" style={{...s.btnOut, textDecoration:'none'}}>
              Our Services <i className="ti ti-arrow-right" aria-hidden="true"></i>
            </a>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'1.5rem',marginTop:'3.5rem',paddingTop:'2.5rem',borderTop:'1px solid #e8d0d4'}}>
            {[['10+','Years'],['150+','Projects'],['99%','Uptime'],['24/7','Support']].map(([n,l]) => (
              <div key={l}>
                <div style={{fontFamily:"'DM Serif Display',serif",fontSize:'2rem',color:'#0b1e3d',fontWeight:400}}><span style={{color:'#9b2335'}}>{n}</span></div>
                <div style={{fontSize:'0.75rem',color:'#8a9ab8',letterSpacing:'0.06em',textTransform:'uppercase'}}>{l}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{position:'relative',overflow:'hidden'}}>
          <Image
            src="https://images.unsplash.com/photo-1552664730-d307ca884978?w=900&q=80"
            alt="IT professionals in a strategy meeting"
            fill
            style={{objectFit:'cover'}}
            priority
          />
          <div style={{position:'absolute',inset:0,background:'linear-gradient(to right, rgba(255,255,255,0.15), transparent)'}}></div>
        </div>
      </section>

      {/* TRUST BAR */}
      <div style={{background:'#0b1e3d',padding:'1.4rem 4rem',display:'flex',alignItems:'center',gap:'3rem'}}>
        <span style={{fontSize:'0.7rem',letterSpacing:'0.14em',textTransform:'uppercase',color:'rgba(255,255,255,0.4)',fontWeight:600,whiteSpace:'nowrap'}}>Trusted by</span>
        <div style={{display:'flex',gap:'3rem',flexWrap:'wrap'}}>
          {['Meridian Group','Castlepoint','Altis Health','Bravo Logistics','Zentra Capital'].map(n => (
            <span key={n} style={{fontSize:'0.9rem',color:'rgba(255,255,255,0.55)',fontWeight:600}}>{n}</span>
          ))}
        </div>
      </div>

      {/* SERVICES */}
      <section style={{...s.sec, background:'#f7f0f1'}} id="services">
        <div style={s.eye}><span style={{display:'block',width:20,height:2,background:'#9b2335',borderRadius:2}}></span>What we do</div>
        <div style={s.h2}>Full-spectrum IT services<br/>under one roof</div>
        <p style={s.sub}>From strategy to execution, we cover every layer of your technology so you never need to stitch together multiple vendors.</p>
        <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'1.5rem'}}>
          {services.map(svc => (
            <div key={svc.title} style={{...s.card, cursor:'default'}}>
              <div style={{width:50,height:50,borderRadius:12,background:'#f7f0f1',border:'1px solid #e8d0d4',display:'flex',alignItems:'center',justifyContent:'center',marginBottom:'1.5rem',color:'#1558d6',fontSize:'1.4rem'}}>
                <i className={`ti ${svc.icon}`} aria-hidden="true"></i>
              </div>
              <h3 style={{fontSize:'1rem',fontWeight:700,color:'#0b1e3d',marginBottom:'0.7rem'}}>{svc.title}</h3>
              <p style={{fontSize:'0.85rem',color:'#4a5e7a',lineHeight:1.78,fontWeight:300}}>{svc.desc}</p>
              <a href="#contact" style={{fontSize:'0.8rem',color:'#9b2335',marginTop:'1.3rem',display:'inline-flex',alignItems:'center',gap:5,fontWeight:600}}>
                Get started <i className="ti ti-arrow-right" aria-hidden="true"></i>
              </a>
            </div>
          ))}
          <div style={{...s.card,background:'#9b2335',border:'none',display:'flex',flexDirection:'column',justifyContent:'center'}}>
            <i className="ti ti-message-circle" style={{fontSize:'2rem',color:'rgba(255,255,255,0.6)',marginBottom:'1rem'}} aria-hidden="true"></i>
            <h3 style={{fontSize:'1rem',fontWeight:700,color:'#fff',marginBottom:'0.7rem'}}>Not sure where to start?</h3>
            <p style={{fontSize:'0.85rem',color:'rgba(255,255,255,0.7)',lineHeight:1.75,fontWeight:300,marginBottom:'1.5rem'}}>We will help you figure it out with no commitment required.</p>
            <a href="#contact" style={{background:'#fff',color:'#9b2335',padding:'0.7rem 1.4rem',borderRadius:6,fontSize:'0.85rem',fontWeight:700,display:'inline-flex',alignItems:'center',gap:6,alignSelf:'flex-start'}}>
              Talk to an expert <i className="ti ti-arrow-right" aria-hidden="true"></i>
            </a>
          </div>
        </div>
      </section>

      {/* ABOUT WITH IMAGE */}
      <section style={{background:'#fff',padding:'0',display:'grid',gridTemplateColumns:'1fr 1fr',minHeight:560,borderTop:'1px solid #e8d0d4',borderBottom:'1px solid #dde5f0'}} id="about">
        <div style={{position:'relative',overflow:'hidden',minHeight:500}}>
          <Image
            src="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=900&q=80"
            alt="Team discussing IT solutions"
            fill
            style={{objectFit:'cover'}}
          />
        </div>
        <div style={{padding:'5rem 4rem',display:'flex',flexDirection:'column',justifyContent:'center'}}>
          <div style={s.eye}><span style={{display:'block',width:20,height:2,background:'#9b2335',borderRadius:2}}></span>About Palstek Corp</div>
          <h2 style={{...s.h2}}>Boutique expertise.<br/>Enterprise-grade delivery.</h2>
          <p style={{color:'#4a5e7a',fontSize:'0.92rem',lineHeight:1.85,fontWeight:300,marginBottom:'1rem'}}>
            Palstek Corp was built on a simple idea: businesses deserve an IT partner that actually understands their goals, not just their ticket queue. We work as an extension of your team.
          </p>
          <p style={{color:'#4a5e7a',fontSize:'0.92rem',lineHeight:1.85,fontWeight:300,marginBottom:'1.8rem'}}>
            Our consultants bring deep experience across healthcare, finance, logistics, and professional services — with the technical depth to deliver, not just advise.
          </p>
          <div style={{display:'flex',gap:'0.6rem',flexWrap:'wrap'}}>
            {['AWS Partner','Microsoft Gold','SOC 2 Advisory','ISO 27001 Aligned'].map(c => (
              <span key={c} style={{background:'#f7f0f1',border:'1px solid #e8d0d4',color:'#0b1e3d',fontSize:'0.75rem',padding:'0.4rem 1rem',borderRadius:100,fontWeight:600}}>{c}</span>
            ))}
          </div>
        </div>
      </section>

      {/* SOLUTIONS IMAGE SECTION */}
      <section style={{background:'#0b1e3d',padding:'6rem 4rem',display:'grid',gridTemplateColumns:'1fr 1fr',gap:'4rem',alignItems:'center'}}>
        <div>
          <div style={{...s.eye,color:'#e8909a'}}><span style={{display:'block',width:20,height:2,background:'#6fa3ff',borderRadius:2}}></span>Our Approach</div>
          <h2 style={{fontFamily:"'DM Serif Display',serif",fontSize:'2.6rem',color:'#fff',lineHeight:1.15,marginBottom:'1rem',fontWeight:400}}>
            Practical solutions that drive real results
          </h2>
          <p style={{color:'#8a9ab8',fontSize:'0.95rem',lineHeight:1.85,fontWeight:300,marginBottom:'2rem'}}>
            We don't believe in cookie-cutter answers. Every engagement starts with deep discovery so our recommendations are grounded in your specific context, constraints, and goals.
          </p>
          {['Dedicated senior consultants on every project','Weekly progress reports, no surprises','Fixed-scope or flexible retainer engagements','Post-delivery support included as standard'].map(item => (
            <div key={item} style={{display:'flex',alignItems:'center',gap:12,marginBottom:'1rem'}}>
              <div style={{width:24,height:24,borderRadius:'50%',background:'rgba(26,108,255,0.2)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                <i className="ti ti-check" style={{fontSize:'0.8rem',color:'#e8909a'}} aria-hidden="true"></i>
              </div>
              <span style={{color:'#c8d8f0',fontSize:'0.9rem',fontWeight:300}}>{item}</span>
            </div>
          ))}
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'1rem'}}>
          <div style={{borderRadius:12,overflow:'hidden',height:220,position:'relative'}}>
            <Image src="https://images.unsplash.com/photo-1531482615713-2afd69097998?w=600&q=80" alt="Team collaboration" fill style={{objectFit:'cover'}} />
          </div>
          <div style={{borderRadius:12,overflow:'hidden',height:220,position:'relative',marginTop:'2rem'}}>
            <Image src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=600&q=80" alt="IT solution consulting" fill style={{objectFit:'cover'}} />
          </div>
          <div style={{borderRadius:12,overflow:'hidden',height:220,position:'relative',marginTop:'-2rem'}}>
            <Image src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600&q=80" alt="Business meeting" fill style={{objectFit:'cover'}} />
          </div>
          <div style={{borderRadius:12,overflow:'hidden',height:220,position:'relative'}}>
            <Image src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&q=80" alt="Team working together" fill style={{objectFit:'cover'}} />
          </div>
        </div>
      </section>

      {/* PROCESS */}
      <section style={{...s.sec,background:'#fff'}} id="process">
        <div style={s.eye}><span style={{display:'block',width:20,height:2,background:'#9b2335',borderRadius:2}}></span>How we work</div>
        <div style={s.h2}>A repeatable process<br/>that delivers results</div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'2rem',marginTop:'3rem',position:'relative'}}>
          <div style={{position:'absolute',top:22,left:'calc(12.5% + 16px)',right:'calc(12.5% + 16px)',height:2,background:'#e8d0d4',borderRadius:2}}></div>
          {steps.map((step, i) => (
            <div key={step.n} style={{textAlign:'center',padding:'0 1rem'}}>
              <div style={{width:46,height:46,borderRadius:'50%',background:i===0?'#9b2335':'#f9edef',border:`2px solid ${i===0?'#9b2335':'#e8d0d4'}`,display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 1.5rem',fontSize:'0.82rem',fontWeight:700,color:i===0?'#fff':'#0b1e3d',position:'relative',zIndex:1,boxShadow:i===0?'0 6px 20px rgba(155,35,53,0.4)':'none'}}>
                {step.n}
              </div>
              <h4 style={{fontSize:'0.92rem',fontWeight:700,color:'#0b1e3d',marginBottom:'0.6rem'}}>{step.title}</h4>
              <p style={{fontSize:'0.82rem',color:'#4a5e7a',lineHeight:1.7,fontWeight:300}}>{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* MEETING IMAGE SECTION */}
      <section style={{position:'relative',height:480,overflow:'hidden'}}>
        <Image
          src="https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=1400&q=80"
          alt="Professional IT team meeting"
          fill
          style={{objectFit:'cover'}}
        />
        <div style={{position:'absolute',inset:0,background:'rgba(11,30,61,0.72)',display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',textAlign:'center',padding:'2rem'}}>
          <h2 style={{fontFamily:"'DM Serif Display',serif",fontSize:'3rem',color:'#fff',fontWeight:400,marginBottom:'1rem',maxWidth:640,lineHeight:1.2}}>
            Ready to transform your IT infrastructure?
          </h2>
          <p style={{color:'rgba(255,255,255,0.7)',fontSize:'1rem',marginBottom:'2rem',fontWeight:300}}>Join 40+ companies already working with Palstek Corp.</p>
          <a href="#contact" style={{...s.btn,textDecoration:'none',fontSize:'1rem',padding:'1rem 2.5rem'}}>
            <i className="ti ti-calendar" aria-hidden="true"></i> Schedule a Free Consultation
          </a>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section style={{...s.sec,background:'#f7f0f1'}}>
        <div style={s.eye}><span style={{display:'block',width:20,height:2,background:'#9b2335',borderRadius:2}}></span>Client feedback</div>
        <div style={s.h2}>What our clients say</div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'1.5rem',marginTop:'1rem'}}>
          {testimonials.map(t => (
            <div key={t.name} style={{...s.card}}>
              <div style={{fontFamily:"'DM Serif Display',serif",fontSize:'2.5rem',color:'#9b2335',lineHeight:1,marginBottom:'0.8rem',opacity:0.5}}>"</div>
              <p style={{fontSize:'0.9rem',color:'#4a5e7a',lineHeight:1.82,fontWeight:300,marginBottom:'1.5rem'}}>{t.text}</p>
              <div style={{display:'flex',alignItems:'center',gap:12,paddingTop:'1.2rem',borderTop:'1px solid #e8d0d4'}}>
                <div style={{width:38,height:38,borderRadius:'50%',background:'#9b2335',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'0.75rem',fontWeight:700,color:'#fff'}}>{t.initials}</div>
                <div>
                  <div style={{fontSize:'0.85rem',fontWeight:700,color:'#0b1e3d'}}>{t.name}</div>
                  <div style={{fontSize:'0.76rem',color:'#8a9ab8',marginTop:2}}>{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CONTACT */}
      <section style={{...s.sec,background:'#fff'}} id="contact">
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'5rem',maxWidth:1100,margin:'0 auto'}}>
          <div>
            <div style={s.eye}><span style={{display:'block',width:20,height:2,background:'#9b2335',borderRadius:2}}></span>Get in touch</div>
            <h2 style={s.h2}>Let's talk about your IT challenges</h2>
            <p style={{color:'#4a5e7a',fontSize:'0.93rem',lineHeight:1.85,fontWeight:300,marginBottom:'2rem'}}>
              Fill out the form and we'll get back to you within one business day to schedule a free discovery call.
            </p>
            {[
              ['ti-mail','info@palstekcorp.com'],
              ['ti-map-pin','Serving clients nationwide'],
              ['ti-clock','Mon – Fri, 9am – 6pm'],
              ['ti-globe','palstekcorp.com'],
            ].map(([icon,text]) => (
              <div key={text} style={{display:'flex',alignItems:'center',gap:12,marginBottom:'1rem',color:'#4a5e7a',fontSize:'0.87rem',padding:'0.9rem 1.1rem',background:'#f7f0f1',border:'1px solid #e8d0d4',borderRadius:8,fontWeight:500}}>
                <i className={`ti ${icon}`} style={{color:'#9b2335',fontSize:'1.1rem',flexShrink:0}} aria-hidden="true"></i>
                {text}
              </div>
            ))}
            <div style={{marginTop:'2rem',borderRadius:12,overflow:'hidden',position:'relative',height:220}}>
              <Image src="https://images.unsplash.com/photo-1556761175-4b46a572b786?w=700&q=80" alt="Consulting team" fill style={{objectFit:'cover'}} />
            </div>
          </div>
          <div>
            <form onSubmit={handleSubmit} style={{background:'#fff',border:'1px solid #e8d0d4',borderRadius:16,padding:'2.5rem',display:'flex',flexDirection:'column',gap:'1.2rem',boxShadow:'0 12px 50px rgba(155,35,53,0.08)'}}>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'1.2rem'}}>
                {[['first_name','First name','Jane'],['last_name','Last name','Smith']].map(([k,l,p]) => (
                  <div key={k} style={{display:'flex',flexDirection:'column',gap:7}}>
                    <label style={{fontSize:'0.73rem',color:'#4a5e7a',letterSpacing:'0.07em',textTransform:'uppercase',fontWeight:600}}>{l}</label>
                    <input value={form[k]} onChange={e => setForm({...form,[k]:e.target.value})} placeholder={p} required style={{padding:'0.82rem 1.1rem',borderRadius:8,border:'1.5px solid #e8d0d4',background:'#fdf6f7',color:'#1a2540',fontSize:'0.9rem',fontFamily:"'Outfit',sans-serif",outline:'none',width:'100%'}} />
                  </div>
                ))}
              </div>
              {[['email','Work email','jane@company.com','email'],['company','Company','Your company name','text']].map(([k,l,p,t]) => (
                <div key={k} style={{display:'flex',flexDirection:'column',gap:7}}>
                  <label style={{fontSize:'0.73rem',color:'#4a5e7a',letterSpacing:'0.07em',textTransform:'uppercase',fontWeight:600}}>{l}</label>
                  <input type={t} value={form[k]} onChange={e => setForm({...form,[k]:e.target.value})} placeholder={p} required={k==='email'} style={{padding:'0.82rem 1.1rem',borderRadius:8,border:'1.5px solid #e8d0d4',background:'#fdf6f7',color:'#1a2540',fontSize:'0.9rem',fontFamily:"'Outfit',sans-serif",outline:'none',width:'100%'}} />
                </div>
              ))}
              <div style={{display:'flex',flexDirection:'column',gap:7}}>
                <label style={{fontSize:'0.73rem',color:'#4a5e7a',letterSpacing:'0.07em',textTransform:'uppercase',fontWeight:600}}>Service of interest</label>
                <select value={form.service} onChange={e => setForm({...form,service:e.target.value})} style={{padding:'0.82rem 1.1rem',borderRadius:8,border:'1.5px solid #e8d0d4',background:'#fdf6f7',color:'#1a2540',fontSize:'0.9rem',fontFamily:"'Outfit',sans-serif",outline:'none',width:'100%'}}>
                  <option value="">Select a service…</option>
                  {['IT Consulting & Strategy','Cybersecurity','Managed IT Support','Software & Dev Services','Cloud & Infrastructure','Not sure — need guidance'].map(o => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div style={{display:'flex',flexDirection:'column',gap:7}}>
                <label style={{fontSize:'0.73rem',color:'#4a5e7a',letterSpacing:'0.07em',textTransform:'uppercase',fontWeight:600}}>Tell us about your challenge</label>
                <textarea value={form.message} onChange={e => setForm({...form,message:e.target.value})} placeholder="Briefly describe what you're trying to achieve…" rows={5} style={{padding:'0.82rem 1.1rem',borderRadius:8,border:'1.5px solid #e8d0d4',background:'#fdf6f7',color:'#1a2540',fontSize:'0.9rem',fontFamily:"'Outfit',sans-serif",outline:'none',width:'100%',resize:'vertical',lineHeight:1.6}} />
              </div>
              <button type="submit" disabled={sending} style={{...s.btn,alignSelf:'flex-start',opacity:sending?0.6:1}}>
                <i className="ti ti-send" aria-hidden="true"></i>
                {sending ? 'Sending…' : 'Send message'}
              </button>
              {status === 'success' && <div style={{fontSize:'0.85rem',padding:'0.9rem 1.1rem',borderRadius:8,background:'rgba(29,158,117,0.08)',border:'1px solid rgba(29,158,117,0.25)',color:'#1a8f69'}}>Message sent! We'll be in touch within one business day.</div>}
              {status === 'error' && <div style={{fontSize:'0.85rem',padding:'0.9rem 1.1rem',borderRadius:8,background:'rgba(226,75,74,0.07)',border:'1px solid rgba(226,75,74,0.2)',color:'#c0392b'}}>Something went wrong. Please try again.</div>}
            </form>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{background:'#0b1e3d',padding:'2.2rem 4rem',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <div style={{width:28,height:28,background:'#9b2335',borderRadius:6,display:'flex',alignItems:'center',justifyContent:'center'}}>
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3,10 8,5 12,10 17,5"/><line x1="3" y1="15" x2="17" y2="15"/>
            </svg>
          </div>
          <span style={{fontFamily:"'Outfit',sans-serif",fontSize:'1rem',fontWeight:700,color:'#fff'}}>Palstek<span style={{color:'#e8909a'}}>Corp</span></span>
        </div>
        <div style={{display:'flex',gap:'2rem'}}>
          {['Services','About','Process','Contact'].map(l => (
            <a key={l} href={`#${l.toLowerCase()}`} style={{fontSize:'0.8rem',color:'rgba(255,255,255,0.4)'}}>{l}</a>
          ))}
        </div>
        <p style={{fontSize:'0.78rem',color:'rgba(255,255,255,0.35)'}}>© 2026 Palstek Corp. All rights reserved.</p>
      </footer>
    </>
  )
}
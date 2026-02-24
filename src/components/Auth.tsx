import React, { useState, useEffect, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { LogIn, UserPlus, TrendingUp, Shield, Zap } from 'lucide-react'

const AnimatedBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d'); if (!ctx) return
    let animId: number
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight }
    resize(); window.addEventListener('resize', resize)
    class Particle {
      x=Math.random()*canvas.width; y=Math.random()*canvas.height
      size=Math.random()*2+0.5; speedX=(Math.random()-0.5)*0.4; speedY=(Math.random()-0.5)*0.4
      opacity=Math.random()*0.5+0.1
      color=['#C9A96E','#E8C49A','#B8860B','#DAA520','#fff'][Math.floor(Math.random()*5)]
      update(){ this.x+=this.speedX; this.y+=this.speedY
        if(this.x<0)this.x=canvas.width; if(this.x>canvas.width)this.x=0
        if(this.y<0)this.y=canvas.height; if(this.y>canvas.height)this.y=0 }
      draw(){ ctx!.beginPath(); ctx!.arc(this.x,this.y,this.size,0,Math.PI*2)
        ctx!.fillStyle=this.color; ctx!.globalAlpha=this.opacity; ctx!.fill(); ctx!.globalAlpha=1 }
    }
    const particles = Array.from({length:120},()=>new Particle())
    let time=0
    const animate=()=>{
      ctx.fillStyle='rgba(5,8,22,1)'; ctx.fillRect(0,0,canvas.width,canvas.height)
      ;[{x:.15,y:.25,r:180,c:'201,169,110'},{x:.85,y:.6,r:220,c:'30,58,138'},{x:.5,y:.85,r:150,c:'139,92,246'}]
        .forEach((o,i)=>{ const pulse=Math.sin(time*.02+i*2)*20
          const g=ctx.createRadialGradient(o.x*canvas.width,o.y*canvas.height,0,o.x*canvas.width,o.y*canvas.height,o.r+pulse)
          g.addColorStop(0,`rgba(${o.c},.10)`); g.addColorStop(1,`rgba(${o.c},0)`)
          ctx.beginPath(); ctx.arc(o.x*canvas.width,o.y*canvas.height,o.r+pulse,0,Math.PI*2); ctx.fillStyle=g; ctx.fill() })
      for(let i=0;i<particles.length;i++) for(let j=i+1;j<particles.length;j++){
        const dx=particles[i].x-particles[j].x, dy=particles[i].y-particles[j].y, d=Math.sqrt(dx*dx+dy*dy)
        if(d<100){ ctx.beginPath(); ctx.moveTo(particles[i].x,particles[i].y); ctx.lineTo(particles[j].x,particles[j].y)
          ctx.strokeStyle=`rgba(201,169,110,${.12*(1-d/100)})`; ctx.lineWidth=.5; ctx.stroke() } }
      particles.forEach(p=>{p.update();p.draw()})
      time++; animId=requestAnimationFrame(animate)
    }
    animate()
    return ()=>{ cancelAnimationFrame(animId); window.removeEventListener('resize',resize) }
  },[])
  return <canvas ref={canvasRef} className="fixed inset-0 w-full h-full" style={{zIndex:0}} />
}

const FallingCash: React.FC = () => {
  const notes = Array.from({ length: 28 }, (_, i) => ({
    id: i,
    left: 3 + (i * 3.4) % 95,
    delay: (i * 0.4) % 9,
    duration: 7 + (i * 0.7) % 6,
    width: 70 + (i * 7) % 40,
    height: 38 + (i * 3) % 20,
    rotate: -20 + (i * 7) % 40,
    value: ['₹100','₹500','₹2000','₹50','₹200','₹500'][i % 6],
    hue: [42, 38, 45, 40, 44, 36][i % 6],
  }))

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 1 }}>
      <style>{`
        @keyframes cashFall {
          0%   { transform: translateY(-140px) rotate(var(--rot)); opacity: 0; }
          8%   { opacity: 0.75; }
          88%  { opacity: 0.55; }
          100% { transform: translateY(108vh) rotate(calc(var(--rot) + 200deg)); opacity: 0; }
        }
        @keyframes cashSway {
          0%,100% { margin-left: 0px; }
          30%     { margin-left: 22px; }
          70%     { margin-left: -22px; }
        }
      `}</style>
      {notes.map(n => (
        <div key={n.id} style={{
          position: 'absolute',
          left: `${n.left}%`,
          top: 0,
          animation: `cashFall ${n.duration}s ease-in infinite, cashSway ${n.duration * 0.55}s ease-in-out infinite`,
          animationDelay: `${n.delay}s`,
          '--rot': `${n.rotate}deg`,
        } as any}>
          <div style={{
            width: n.width,
            height: n.height,
            borderRadius: 7,
            background: `linear-gradient(135deg, hsl(${n.hue},55%,32%), hsl(${n.hue},45%,22%))`,
            border: `2px solid hsl(${n.hue},65%,48%)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: `0 6px 18px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.15)`,
            position: 'relative',
            overflow: 'hidden',
          }}>
            <div style={{ position:'absolute', inset:4, border:`1px solid hsl(${n.hue},55%,52%)`, borderRadius:4, opacity:0.4 }} />
            <div style={{ position:'absolute', top:0, left:0, right:0, height:'38%', background:'linear-gradient(to bottom,rgba(255,255,255,0.14),transparent)', borderRadius:'5px 5px 0 0' }} />
            <span style={{
              color: `hsl(${n.hue},85%,82%)`,
              fontSize: n.height * 0.36,
              fontWeight: 900,
              fontFamily: 'monospace',
              letterSpacing: '-0.5px',
              textShadow: '0 1px 4px rgba(0,0,0,0.6)',
              zIndex: 1,
            }}>{n.value}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

const FloatingStat: React.FC<{label:string;value:string;delay:string;position:string}> = ({label,value,delay,position}) => (
  <div className={`absolute ${position} hidden lg:block`} style={{animation:`float 6s ease-in-out infinite`,animationDelay:delay}}>
    <div style={{background:'rgba(255,255,255,0.04)',backdropFilter:'blur(12px)',border:'1px solid rgba(201,169,110,0.15)',borderRadius:12,padding:'10px 16px'}}>
      <p style={{color:'rgba(255,255,255,0.35)',fontSize:11,marginBottom:2}}>{label}</p>
      <p style={{color:'#C9A96E',fontWeight:700,fontSize:15}}>{value}</p>
    </div>
  </div>
)

// ── Broke2Bougie SVG Logo Icon ─────────────────────────────────
const B2BIcon: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Arrow going up */}
    <path d="M32 52 L32 18" stroke="url(#goldGrad)" strokeWidth="4" strokeLinecap="round"/>
    <path d="M20 30 L32 16 L44 30" stroke="url(#goldGrad)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
    {/* Small building top */}
    <rect x="27" y="10" width="10" height="8" rx="1" fill="url(#goldGrad)" opacity="0.9"/>
    <rect x="25" y="14" width="14" height="5" rx="1" fill="url(#goldGrad)" opacity="0.7"/>
    {/* Coin bottom-left */}
    <circle cx="18" cy="44" r="6" stroke="url(#goldGrad)" strokeWidth="2" fill="none"/>
    <text x="18" y="48" textAnchor="middle" fontSize="7" fill="url(#goldGrad)" fontWeight="bold">₹</text>
    <defs>
      <linearGradient id="goldGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#E8C49A"/>
        <stop offset="100%" stopColor="#B8860B"/>
      </linearGradient>
    </defs>
  </svg>
)

export const Auth: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { signIn, signUp } = useAuth()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setError('')
    try { if (isLogin) { await signIn(email, password) } else { await signUp(email, password) } }
    catch (err: any) { setError(err.message) }
    finally { setLoading(false) }
  }

  const inputStyle: React.CSSProperties = {
    width:'100%', padding:'13px 16px', borderRadius:12, fontSize:14, boxSizing:'border-box',
    background:'rgba(255,255,255,0.06)', border:'1px solid rgba(201,169,110,0.2)',
    color:'#fff', outline:'none', transition:'border .2s',
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 overflow-hidden">
      <AnimatedBackground />
      <FallingCash />

      <FloatingStat label="Portfolio Growth" value="+24.8%" delay="0s" position="top-32 left-16" />
      <FloatingStat label="Monthly Savings" value="₹12,400" delay="1.5s" position="top-48 right-20" />
      <FloatingStat label="Tracked Expenses" value="3,891" delay="3s" position="bottom-40 left-20" />
      <FloatingStat label="Burn Rate" value="₹420/day" delay="2s" position="bottom-32 right-16" />

      <div className="relative w-full max-w-md" style={{zIndex:10}}>
        <div style={{
          background:'rgba(255,255,255,0.04)', backdropFilter:'blur(28px)', WebkitBackdropFilter:'blur(28px)',
          border:'1px solid rgba(201,169,110,0.18)', borderRadius:24, padding:'48px 40px',
          boxShadow:'0 32px 64px rgba(0,0,0,0.6), inset 0 1px 0 rgba(201,169,110,0.1)',
        }}>
          <div className="text-center mb-8">
            {/* Logo circle — gold ring like reference */}
            <div style={{
              width:72, height:72, borderRadius:'50%',
              background:'linear-gradient(135deg,#1e3a5f,#0f172a)',
              border:'2px solid rgba(201,169,110,0.6)',
              display:'flex', alignItems:'center', justifyContent:'center',
              margin:'0 auto 16px',
              boxShadow:'0 0 32px rgba(201,169,110,0.25), inset 0 0 20px rgba(201,169,110,0.05)',
              animation:'logoPulse 3s ease-in-out infinite',
            }}>
              <B2BIcon size={36} />
            </div>
            {/* Brand name styled like the logo */}
            <h1 style={{
              fontSize: 26, fontWeight: 800, letterSpacing: '0.08em',
              background: 'linear-gradient(90deg, #E8C49A, #C9A96E, #DAA520)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              backgroundClip: 'text', marginBottom: 4,
            }}>
              BROKE2BOUGIE
            </h1>
            <p style={{color:'rgba(255,255,255,0.35)',fontSize:12,letterSpacing:'0.05em'}}>Track smarter. Save better. Live rich. 🇮🇳</p>
          </div>

          {/* Tab switcher */}
          <div style={{display:'flex',background:'rgba(255,255,255,0.04)',borderRadius:12,padding:4,marginBottom:28,border:'1px solid rgba(201,169,110,0.12)'}}>
            {['Sign In','Sign Up'].map(tab=>(
              <button key={tab} onClick={()=>{setIsLogin(tab==='Sign In');setError('')}} style={{
                flex:1,padding:'10px 0',borderRadius:9,fontSize:13,fontWeight:600,transition:'all .2s',
                background:(tab==='Sign In')===isLogin?'linear-gradient(135deg,#B8860B,#DAA520)':'transparent',
                color:(tab==='Sign In')===isLogin?'#0f172a':'rgba(255,255,255,0.35)',
                border:'none',cursor:'pointer',
                boxShadow:(tab==='Sign In')===isLogin?'0 4px 16px rgba(201,169,110,0.3)':'none',
              }}>{tab}</button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{display:'flex',flexDirection:'column',gap:16}}>
            {[{t:'email',p:'you@email.com',l:'Email',v:email,s:setEmail},{t:'password',p:'••••••••',l:'Password',v:password,s:setPassword}].map(f=>(
              <div key={f.t}>
                <label style={{color:'rgba(255,255,255,0.5)',fontSize:13,fontWeight:500,display:'block',marginBottom:8}}>{f.l}</label>
                <input type={f.t} placeholder={f.p} required value={f.v}
                  onChange={e=>f.s(e.target.value)} style={inputStyle}
                  onFocus={e=>e.target.style.borderColor='rgba(201,169,110,0.6)'}
                  onBlur={e=>e.target.style.borderColor='rgba(201,169,110,0.2)'}
                />
              </div>
            ))}

            {error && (
              <div style={{background:'rgba(239,68,68,0.12)',border:'1px solid rgba(239,68,68,0.3)',borderRadius:10,padding:'12px 14px',color:'#FCA5A5',fontSize:13}}>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} style={{
              width:'100%',padding:'14px',borderRadius:12,fontSize:15,fontWeight:700,
              cursor:loading?'not-allowed':'pointer',
              background:loading?'rgba(184,134,11,0.4)':'linear-gradient(135deg,#B8860B,#DAA520,#C9A96E)',
              color:'#0f172a',border:'none',display:'flex',alignItems:'center',justifyContent:'center',gap:8,
              boxShadow:'0 8px 24px rgba(201,169,110,0.3)',transition:'transform .15s',marginTop:4,
              letterSpacing:'0.04em',
            }}
              onMouseEnter={e=>{if(!loading)(e.currentTarget).style.transform='scale(1.02)'}}
              onMouseLeave={e=>{(e.currentTarget).style.transform='scale(1)'}}>
              {loading?'Processing…':(<>{isLogin?<LogIn style={{width:16,height:16}}/>:<UserPlus style={{width:16,height:16}}/>}{isLogin?'Sign In':'Create Account'}</>)}
            </button>
          </form>

          <div style={{display:'flex',justifyContent:'center',gap:24,marginTop:28}}>
            {[{icon:Shield,label:'Secure'},{icon:Zap,label:'Instant'},{icon:TrendingUp,label:'Insights'}].map(({icon:Icon,label})=>(
              <div key={label} style={{display:'flex',flexDirection:'column',alignItems:'center',gap:4}}>
                <Icon style={{width:15,height:15,color:'rgba(201,169,110,0.4)'}}/>
                <span style={{color:'rgba(255,255,255,0.2)',fontSize:10}}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
        @keyframes logoPulse{
          0%,100%{box-shadow:0 0 32px rgba(201,169,110,0.25), inset 0 0 20px rgba(201,169,110,0.05)}
          50%{box-shadow:0 0 52px rgba(218,165,32,0.45), inset 0 0 28px rgba(201,169,110,0.1)}
        }
        input::placeholder{color:rgba(255,255,255,0.18)}
      `}</style>
    </div>
  )
}

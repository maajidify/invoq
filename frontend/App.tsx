import {Button} from "./components/ui/button"
import {DemoPlayer} from './DemoPlayer'
import {UsageBurst} from './UsageBurst'
import {Input} from "./components/ui/input"
import {useEffect,useRef,useState} from 'react'
import {GoogleSignIn,type Vendor} from './GoogleSignIn'
import pressArt from './art/letterpress.webp'
import {SampleAgreement} from './SampleAgreement'
import {ProductStory} from './ProductStory'
import {createRoot} from 'react-dom/client'
import {api,usd,type Deal,type Evidence,type StripeState} from './api'

type IntakeRequest = {kind:'upload'|'sample'; name:string}

function Upload({open,busy,pending,error,vendor,onLogout}:{
 open:(file?:File)=>void; busy:boolean; pending:IntakeRequest|null; error:string; vendor:Vendor|null; onLogout:()=>void
}){
 const input=useRef<HTMLInputElement>(null)
 const [drag,setDrag]=useState(false)
 return <section className="intro"><header className="mast" id="top"><a href="/" className="wordmark">Invoq</a><nav aria-label="Product navigation"><a href="#product">Product</a><a href="#example">Calculator</a>{vendor?<button onClick={onLogout}>Sign out</button>:<a className="nav-login" href="/sign-in">Sign in ↗</a>}</nav></header>
 <div className={vendor?"hero":"hero welcome"}><div className="opening"><h1>From contract<br/>to <em>invoice.</em></h1><p>Turn a signed agreement into a Stripe billing schedule. Review every charge against the clause it came from.</p>{!vendor&&<div className="hero-actions"><a href="/sign-in" className="primary get-started">Get started <span aria-hidden="true">→</span></a><a href="#sample">View sample</a></div>}<div className="hero-demo"><DemoPlayer/></div></div>
 {!vendor&&<img className="press-art" src={pressArt} width="1100" height="733" alt="" fetchPriority="high"/>}
 {vendor&&<div className="intake"><h2>{pending ? 'Preparing your review' : 'Start with a contract'}</h2>
 <div role="status" aria-atomic="true">
   {pending && <div className="parse-status">
     <span className="parse-spinner" aria-hidden="true"/>
     <div><strong>{pending.name}</strong><p>{pending.kind==='upload'
       ? 'Extracting billing terms with AI and checking them against the PDF.'
       : 'Checking the sample terms against the agreement.'}</p></div>
   </div>}
 </div>
 {!pending && <>
 <button className={'drop '+(drag?'drag':'')} disabled={busy} onClick={()=>input.current?.click()} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);if(!busy&&e.dataTransfer.files[0])open(e.dataTransfer.files[0])}}>
 <span className="fileicon" aria-hidden="true">PDF</span><span><strong>{busy?'Opening saved contract…':'Upload a contract'}</strong><small>Drop a PDF here · up to 20 MB</small></span><span className="arrow">↗</span></button>
 <input ref={input} hidden type="file" accept=".pdf,application/pdf" onChange={e=>{const file=e.target.files?.[0];if(file)open(file);e.target.value=''}}/>
 <button className="quiet" disabled={busy} onClick={()=>open()}>Review sample agreement →</button></>}
 {error&&<p role="alert" className="intake-error">{error}</p>}</div>}</div>
 <SampleAgreement/><ProductStory/></section>
}

function Terms({deal}:{deal:Deal}){
 const s=deal.spec
 const rows:[string,string,Evidence][]=[
 ...s.one_time_fees.map((x):[string,string,Evidence]=>[x.label,usd(x.amount_usd),x]),
 ...s.subscription_phases.map((x):[string,string,Evidence]=>[x.label,usd(x.monthly_amount_usd)+'/mo · '+(x.duration_months?x.duration_months+' months':'ongoing'),x]),
 ...s.metered_usage.tiers.map((x):[string,string,Evidence]=>['Usage '+(x.up_to?'through '+x.up_to.toLocaleString()+' events':'thereafter'),usd(x.unit_amount_usd)+' / '+s.metered_usage.unit_label,s.metered_usage]),
 ...s.credit_commitments.map((x):[string,string,Evidence]=>[x.label,usd(x.amount_usd)+' credit',x]),
 ['Payment terms','Net '+s.client.payment_terms_days,s.client.payment_terms_evidence]]
 return <section className="panel"><h2>Commercial terms</h2>{rows.map(([label,value,c],i)=><details key={i}><summary><span>{label}</span><strong>{value}</strong></summary><blockquote>{c.verbatim_quote}<cite>{c.clause_id} · page {c.page}</cite></blockquote></details>)}</section>
}
function Approval({deal,done}:{deal:Deal;done:(s:StripeState)=>void}){
 const [error,setError]=useState(''),[busy,setBusy]=useState(false)
 return <form className="panel" onSubmit={async e=>{
 e.preventDefault();if(busy)return;const f=Object.fromEntries(new FormData(e.currentTarget));setBusy(true);setError('')
 try{const r=await api<{stripe:StripeState}>('/api/provision-stripe',{deal_id:deal.deal_id,billing_email:f.email,billing_address:{line1:f.line1,city:f.city,state:f.state,postal_code:f.postal_code}});done(r.stripe)}
 catch(e){setError(String(e))}finally{setBusy(false)}
 }}><h2>Billing details</h2><p>Provision this contract in Stripe sandbox.</p><div className="fields">{[['email','Billing email'],['line1','Street address'],['city','City'],['state','State or region (optional)'],['postal_code','Postal code']].map(([name,label])=><label key={name}>{label}<Input type={name==='email'?'email':'text'} name={name} required={name!=='state'}/></label>)}</div><Button type="submit" className="primary" disabled={busy}>{busy?'Provisioning…':'Approve & provision'}</Button>{error&&<p role="alert">{error}</p>}</form>
}
function Billing({deal}:{deal:Deal}){
 const stripe=deal.stripe!, [status,setStatus]=useState(stripe.invoice_status),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[email,setEmail]=useState('')
 useEffect(()=>{
   if(status==='paid')return
   let stopped=false
   let timer:ReturnType<typeof setTimeout>
   async function poll(){
     try {
       if(!document.hidden){
         const r=await api<{status:string}>('/api/deal/'+deal.deal_id+'/payment-status')
         if(!stopped && r.status)setStatus(r.status)
       }
     }catch{/* The next poll retries temporary connection failures. */}
     if(!stopped)timer=setTimeout(poll,5000)
   }
   timer=setTimeout(poll,5000)
   return ()=>{stopped=true;clearTimeout(timer)}
 },[deal.deal_id,status])
 async function run(action:()=>Promise<string>){setBusy(true);try{setMessage(await action())}catch(e){setMessage(String(e))}finally{setBusy(false)}}
 return <section className="panel"><h2>Invoice <span className="tag">{status}</span></h2><p>{stripe.setup_invoice_id}</p><div className="actions"><a className="primary" href={stripe.hosted_invoice_url} target="_blank" rel="noreferrer">Open invoice ↗</a><a href={stripe.portal_url}>Client portal</a>
 <button disabled={busy} onClick={()=>run(async()=>{const r=await api<{status:string}>('/api/deal/'+deal.deal_id+'/billing');setStatus(r.status);return 'Invoice status refreshed.'})}>Refresh status</button>
 </div><UsageBurst dealId={deal.deal_id}/>
 <form onSubmit={e=>{e.preventDefault();run(async()=>{const r=await api<{sent:boolean;mode:string;text?:string;recipient:string}>('/api/send-invoice-email',{deal_id:deal.deal_id,recipient:email});if(r.mode==='resend')return `Invoice email queued for delivery to ${r.recipient}.`;return r.sent?'Invoice email sent.':'Email preview\n'+r.text})}}><label>Invoice recipient<Input required type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><button disabled={busy}>Send invoice email</button></form><p role="status">{message}</p></section>
}
function App(){
 const [deal,setDeal]=useState<Deal|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[tab,setTab]=useState('Terms')
 const [pending,setPending]=useState<IntakeRequest|null>(null)
 const [googleEnabled,setGoogleEnabled]=useState(false)
 const signInPage=location.pathname==='/sign-in'
 const dealId=new URLSearchParams(location.search).get('deal')
 const dealSearch=dealId?'?deal='+encodeURIComponent(dealId):''
 const [vendor,setVendor]=useState<Vendor|null>(null),[checking,setChecking]=useState(true)
 useEffect(()=>{
   api<{user:Vendor|null;google_enabled:boolean}>('/api/auth/session').then(r=>{setVendor(r.user);setGoogleEnabled(r.google_enabled)}).catch(e=>setError(String(e))).finally(()=>setChecking(false))
   const expired=()=>{setDeal(null);setVendor(null)}
   window.addEventListener('invoq-session-expired',expired)
   return ()=>window.removeEventListener('invoq-session-expired',expired)
 },[])
 useEffect(()=>{
   if(checking)return
   if(signInPage && vendor)location.replace('/'+dealSearch)
   if(!signInPage && !vendor && dealId)location.replace('/sign-in'+dealSearch)
 },[checking,signInPage,vendor,dealId,dealSearch])
 async function logout(){
   try{await api('/api/auth/sign-out',{});location.replace('/')}catch(e){setError(String(e))}
 }
 useEffect(()=>{if(!vendor||signInPage)return;let active=true;const id=new URLSearchParams(location.search).get('deal');if(id){setBusy(true);api<Deal>('/api/deal/'+encodeURIComponent(id)).then(d=>{if(active)setDeal(d)}).catch(e=>{if(active)setError(String(e))}).finally(()=>{if(active)setBusy(false)})}return ()=>{active=false}},[vendor])
 async function open(file?:File){
   if(busy)return
   setError('')
   if(file && file.size>20*1024*1024){setError('Choose a PDF smaller than 20 MB.');return}
   const form=new FormData()
   if(file)form.append('pdf_file',file)
   else form.append('sample_id','sample-a')
   setPending(file ? {kind:'upload',name:file.name} : {kind:'sample',name:'Sample agreement'})
   setBusy(true)
   try {
     const result=await api<Deal>('/api/parse-contract',form)
     setDeal(result)
     setTab('Terms')
     history.replaceState(null,'','?deal='+encodeURIComponent(result.deal_id))
     window.scrollTo(0,0)
   } catch(e){setError(e instanceof Error ? e.message : String(e))}
   finally {setPending(null);setBusy(false)}
 }
 if(signInPage)return <main className="sign-in-page"><header className="mast"><a className="wordmark" href="/">Invoq</a><a className="back-home" href="/">← Home</a></header>
 <GoogleSignIn enabled={googleEnabled} checking={checking}/>{error&&<p role="alert">{error}</p>}</main>
 if(!deal)return <main className="landing"><Upload open={open} busy={busy} pending={pending} error={error} vendor={vendor} onLogout={logout}/>{!vendor&&error&&<p role="alert">{error}</p>}</main>
 const failed=deal.audit.filter(x=>x.status==='fail'),complete=deal.status==='provisioned'&&!!deal.stripe
 return <main className="workspace"><header><a className="wordmark" href="/">Invoq</a><nav><DemoPlayer/><a href="/">New contract ↗</a><button onClick={logout}>Sign out</button></nav></header>{error&&<p role="alert">{error}</p>}<div className="heading"><div><small>Contract review</small><h1>{deal.spec.client.name}</h1><p>{deal.source_name} · {deal.page_count} pages · {deal.spec.client.country_iso2}</p></div><span className="tag">{complete?'Provisioned':failed.length?'Review required':'Awaiting approval'}</span></div>
 <div className="columns"><div><nav aria-label="Contract views">{['Terms','Verification'].map(t=><button aria-pressed={t===tab} key={t} onClick={()=>setTab(t)}>{t}</button>)}</nav>{tab==='Terms'?<Terms deal={deal}/>:<section className="panel"><h2>Verification</h2>{[...failed,...deal.audit.filter(x=>x.status==='pass')].map((x,i)=><p key={i}><strong>{x.status==='pass'?'Passed':'Failed'}</strong> · {x.message}</p>)}</section>}</div>
 <aside>{complete?<Billing deal={deal}/>:failed.length||deal.status==='blocked'?<section className="panel"><h2>Approval blocked</h2><p>{failed.length} verification checks require review.</p><button onClick={()=>setTab('Verification')}>Inspect checks</button></section>:<Approval deal={deal} done={stripe=>setDeal({...deal,stripe,status:'provisioned'})}/>}</aside></div></main>
}
createRoot(document.getElementById('root')!).render(<App/>)

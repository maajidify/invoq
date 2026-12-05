import {useRef, useState} from 'react'
import {api, usd} from './api'

type Burst = {
 event_id: string
 events: {identifier:string; raw_events:number; meter_quantity:number}[]
 unit_label:string
 summary:{window_start:number; submitted_units:number; stripe_units:number|null; status:string}
 preview:{id?:string; quantity:number|null; metered_usd:string|null; total_usd:string|null; credits_expected_usd:string|null}
}

export function UsageBurst({dealId}:{dealId:string}) {
 const storageKey = 'invoq-usage-' + dealId
 const [result,setResult] = useState<Burst|null>(null)
 const [error,setError] = useState('')
 const [busy,setBusy] = useState(false)
 const active = useRef(false)
 async function request(refresh:boolean) {
   if(active.current)return
   active.current=true
   setBusy(true)
   setError('')
   try {
     let next:Burst
     if(refresh && result) {
       next=await api<Burst>(`/api/deal/${dealId}/usage/${result.event_id}`)
     } else {
       const id=sessionStorage.getItem(storageKey) || crypto.randomUUID()
       sessionStorage.setItem(storageKey,id)
       next=await api<Burst>('/api/simulate-usage',{deal_id:dealId,event_id:id})
       sessionStorage.removeItem(storageKey)
     }
     setResult(next)
   } catch(e) {setError(String(e))}
   finally {active.current=false;setBusy(false)}
 }
 const money=(value:string|null)=>value===null?'Pending':usd(value)
 return <section aria-label="Metered usage"><h3>Metered usage</h3>
   <button disabled={busy} onClick={()=>request(false)}>Simulate 2,000 events</button>
   {result && <button disabled={busy} onClick={()=>request(true)}>Refresh summary &amp; preview</button>}
   {busy && <p role="status">Checking Stripe…</p>}
   {error && <p role="alert">{error}</p>}
   {result && <div aria-live="polite">
     <p>{result.events.map(e=>e.raw_events.toLocaleString()).join(' + ')} events submitted · one billing unit per {result.unit_label}</p>
     <p>Stripe meter · {new Date(result.summary.window_start*1000).toISOString().slice(11,16)} UTC · {result.summary.stripe_units ?? 'Pending'} units counted / {result.summary.submitted_units} submitted this minute · {result.summary.status}</p>
     <p>Upcoming invoice · {result.preview.quantity ?? 'Pending'} metered units · {money(result.preview.metered_usd)} usage · {money(result.preview.credits_expected_usd)} projected credit · {money(result.preview.total_usd)} invoice total</p>
     <details><summary>Stripe records</summary>{result.events.map(e=><p key={e.identifier}>{e.identifier} · {e.meter_quantity} units</p>)}{result.preview.id && <p>{result.preview.id}</p>}</details>
   </div>}
 </section>
}

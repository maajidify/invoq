import addingMachine from './art/adding-machine.webp'
import {Slider} from "./components/ui/slider"
import {useState} from 'react'
import {usd} from './api'

export function ProductStory(){
  const [month,setMonth]=useState(1)
  const [events,setEvents]=useState(500)
  const units=events/100
  const usage=Math.min(units,100)*0.05+Math.max(units-100,0)*0.02
  return <>
    <section className="story" id="product"><div className="section-title"><small>Product</small><h2>Keep the clause<br/>beside the charge.</h2></div>
      <div className="feature-list">
        <article><h3>Contract review</h3><p>Open a fee to read its source clause. Check the amount, billing unit, and page before approving it.</p></article>
        <article><h3>Ramp schedules</h3><p>Carry an introductory price and its end date into a Stripe subscription schedule.</p></article>
        <article><h3>Usage and credits</h3><p>Meter usage against graduated tiers and preview how a promotional credit affects the next invoice.</p></article>
      </div>
    </section>
    <section className="pricing-example" id="example" aria-labelledby="example-title"><div><small>Interactive example</small><h2 id="example-title">Price a month at Acme.</h2><p>Explore the sample’s recurring charges before credits. The one-time setup fee is billed separately.</p><img className="adding-art" src={addingMachine} width="560" height="373" loading="lazy" alt=""/></div>
      <div className="calculator"><label>Contract month<select value={month} onChange={e=>setMonth(Number(e.target.value))}>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>Month {n}</option>)}</select></label>
      <div className="event-control">Inference events <strong>{events.toLocaleString()}</strong><Slider min={0} max={20000} step={100} value={[events]} onValueChange={([next])=>setEvents(next)} thumbLabel="Inference events"/></div>
      <dl><div><dt>Platform fee</dt><dd>{usd(month<=3?300:900)}</dd></div><div><dt>Metered usage</dt><dd>{usd(usage)}</dd></div><div><dt>Subtotal before credits</dt><dd>{usd((month<=3?300:900)+usage)}</dd></div></dl></div>
    </section>
    <section className="story" id="roadmap"><div className="section-title"><small>Roadmap · planned</small><h2>After the signature.</h2></div><div className="feature-list">
      <article><h3>Contract amendments</h3><p>Compare a revised order form with the active schedule and review exactly which prices would change.</p></article>
      <article><h3>Finance team approvals</h3><p>Route exceptions to a second reviewer and record who approved each billing change.</p></article>
    </div></section>
    <footer className="brand-foot"><a className="wordmark" href="/">Invoq</a><a href="#top">Back to top ↑</a></footer>
  </>
}

import {Audio} from '@remotion/media';
import {AbsoluteFill, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';
import type {CSSProperties, ReactNode} from 'react';
import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import './film.css';

const pdf = 'Acme_Robotics_MSA.pdf';
const domain = 'invoq.golnk.in';
const invoiceQuote = 'Client shall pay a one-time onboarding fee of $500.00 USD upon execution';
const out = Easing.out(Easing.cubic);
function tween(f:number, a:number, b:number, from=0, to=1) {
  return interpolate(f,[a,b],[from,to],{easing:out,extrapolateLeft:'clamp',extrapolateRight:'clamp'});
}
function appear(f:number, at:number, dy=14):CSSProperties {
  return {opacity:tween(f,at,at+12),transform:`translateY(${tween(f,at,at+21,dy,0)}px)`};
}
function Eyebrow({children}:{children:ReactNode}) {
  return <div className="eyebrow">{children}</div>;
}
function PdfIcon() {
  return <svg viewBox="0 0 36 42" width="36" height="42" fill="none"><path d="M5 1.5h17L31 11v29.5H5zM22 2v10h9M10 24h15m-15 5h11" stroke="currentColor" strokeWidth="1.6"/></svg>;
}
function Statement() {
  const f=useCurrentFrame();
  return <div className="center" style={{opacity:tween(f,112,119,1,0)}}><div className="statement">
    <div style={appear(f+6,0)}><Eyebrow>01 · THE B2B BILLING BOTTLENECK</Eyebrow></div>
    <h1 style={appear(f+3,0)}>Enterprise pricing lives in PDFs.</h1>
    <p style={appear(f,6)}>Manual re-entry into Stripe breaks ramp schedules, meters, and buyer trust.</p>
  </div></div>;
}
const terms=[
  ['2.2','Setup','$500.00','Upon execution'],
  ['2.3','Ramp subscription','$300.00/mo','Months 1–3'],
  ['2.4','Standard subscription','$900.00/mo','Month 4+'],
  ['3.2','Credit','$150.00','Usage only']
];
function RampChart({f}:{f:number}) {
  const reveal=tween(f,26,69);
  return <svg viewBox="0 0 664 140" className="ramp-chart"><defs><clipPath id="reveal"><rect width={664*reveal} height="140"/></clipPath></defs>
    {[24,91].map(y=><path key={y} d={`M54 ${y}H642`} stroke="#28282d" strokeDasharray="3 6"/>)}
    <g className="chart-label"><text x="0" y="30">$900</text><text x="0" y="96">$300</text>
    {[['M1',61],['M2',236],['M3',411],['M4',590]].map(([s,x])=><text key={s} x={x} y="130">{s}</text>)}</g>
    <g clipPath="url(#reveal)"><path d="M66 91H584V24H633" fill="none" stroke="#f97316" strokeWidth="2.5" strokeDasharray="6 5"/>
    <path d="M66 91H633" stroke="#bababc" strokeWidth="2.5"/><circle cx="633" cy="91" r="5" fill="#ff8298"/></g></svg>;
}
function Comparison() {
  const f=useCurrentFrame();
  return <div className="compare" style={{opacity:tween(f,231,239,1,0)}}>
    <div className="compare-title" style={appear(f,0)}><Eyebrow>01 · THE B2B BILLING BOTTLENECK</Eyebrow><h2>One missed ramp. <span>Six hundred dollars.</span></h2></div>
    <div className="pair"><div className="panel comparison-card" style={appear(f,3)}><header><PdfIcon/><b>{pdf}</b></header>
    <div className="source-rows">{terms.map(([sec,title,amount,period],i)=><div className="source-row" key={sec} style={appear(f,8+i*4,7)}><div><code>SEC {sec}</code><strong>{title}</strong></div><div><b>{amount}</b><small>{period}</small></div></div>)}</div></div>
    <div className="panel comparison-card" style={appear(f,8)}><header><span className="stripe-s">s</span><b>Manual Stripe Entry</b></header><div className="manual">
      <div className="field-label">Recurring price <code>MONTH 4</code></div><div className="price-input"><span>$</span>300.00 <small>/ month</small></div>
      <div className="legend"><i/>Contract ramp <i/>Manual entry</div><RampChart f={f}/>
      <div className="alert" style={appear(f,155,10)}><b>!</b>−$600/mo Missed Ramp · Invoice Disputed</div>
    </div></div></div>
  </div>;
}
function Lockup({outro=false}:{outro?:boolean}) {
  const f=useCurrentFrame(), p=spring({frame:f+1,fps:30,config:{damping:22,stiffness:106}});
  return <div className="center"><div className={'lockup '+(outro?'outro':'')} style={{opacity:outro?1:tween(f,111,119,1,0)}}>
    <div className="launch-wordmark" style={{opacity:tween(f,0,11),transform:`scale(${.952+.048*p})`}}>Invoq</div>
    <div className="lock-tag" style={appear(f,9)}>{outro?'Autonomous Contract-to-Billing Infrastructure':'Contracts that verify their own clauses and bill themselves.'}</div>
    {outro&&<div className="end-url" style={appear(f,22,6)}>{domain}</div>}
  </div></div>;
}
const proof=[
  ['2.2','$500.00','fee of $500.00 USD upon execution.'],
  ['2.3','$300.00/mo','During the initial three-month ramp period, Client shall pay $300.00 USD per month.'],
  ['2.4','$900.00/mo','the recurring base platform fee shall adjust to $900.00 USD per month.'],
  ['3.1','$0.05 / $0.02','Usage is billed at $0.05 USD per 100 inference events up to 10,000 events, and $0.02 USD per 100 inference events thereafter.'],
  ['3.2','$150.00','Provider grants Client $150.00 USD in promotional usage credits, applicable to metered usage only.']
];
function SiteMast({intake=false}:{intake?:boolean}) {
  return <div className="site-mast"><span className="site-wordmark">Invoq</span><nav>{intake?<><span>Product</span><span>Calculator</span></>:<span>New contract ↗</span>}<span>Sign out</span></nav></div>;
}
function Intake({f}:{f:number}) {
  const dropped=f>=505;
  return <div className="webpage" style={{opacity:tween(f,515,521,1,0)}}><SiteMast intake/>
    <div className="landing-hero"><div><div className="site-headline">From contract<br/>to <em>invoice.</em></div><p>Turn a signed agreement into a Stripe billing schedule. Review every charge against the clause it came from.</p></div>
      <div className="panel upload"><h3>Start with a contract</h3><div className={'drop '+(f>=492?'target':'')}><span className="file-icon">PDF</span><div><b>{dropped?'Reading contract…':'Upload a contract'}</b><small>{dropped?pdf:'Drop a PDF here · up to 20 MB'}</small></div><span>↗</span></div><div className="quiet">Review sample agreement →</div></div>
    </div></div>;
}
function Verification({f}:{f:number}) {
  const count=proof.filter((_,i)=>f>=532+i*13).length;
  return <div className="panel verification"><div className="panel-heading"><h3>Deterministic Trust Guardrail</h3><code className="check-count">{count} / 5</code></div>
    {proof.map(([section,amount,quote],i)=><div className="proof-row" key={section} style={appear(f,532+i*13,5)}>
      <span className="pass">PASS</span><div className="proof-id"><code>§ {section} · p.1</code><b>{amount}</b></div><blockquote>“{quote}”</blockquote></div>)}
    <div className="guard-status" style={appear(f,602,4)}><i/>VERIFIED_READY</div></div>;
}
function Approval({f}:{f:number}) {
  return <div className="panel approval"><h3>Billing details</h3><p>Provision this contract in Stripe sandbox.</p>
    <div className="billing-fields"><label>Billing email</label><div>billing@acme.example</div><label>Billing country</label><div>United States</div></div>
    <div className={'action approve '+(f>=676?'confirmed':f>=602?'enabled':'disabled')} style={{transform:`scale(${f>=665&&f<673?.985:1})`}}>{f>=676?'Provisioned ✓':f>=665?'Provisioning…':'Approve & Provision Stripe Rails'}</div></div>;
}
// The product demo masks resource identifiers just as it masks the buyer's account details.
const resources=[['Customer','cus_…uErE'],['Subscription schedule','sub_sched_…Fjzb'],['Usage meter','mtr_…LWcq'],['Credit grant','credgr_…LKY4']];
function Provisioned({f}:{f:number}) {
  const count=Math.round(tween(f,720,811,0,2000));
  const used=Math.floor(count/100)*.05;
  return <><div className="panel resources"><div className="panel-heading"><h3>Stripe billing infrastructure</h3><span className="status success">Provisioned ✓</span></div>
    {resources.map(([label,id],i)=><div className="resource" key={id} style={appear(f,694+i*5,6)}><span>{label}</span><code>{id}</code></div>)}
    <div className="schedule"><code>SUBSCRIPTION SCHEDULE</code><div><b>$300.00<small>/mo</small></b><span>→</span><b>$900.00<small>/mo</small></b></div><p>Months 1–3 <span>Month 4 onward</span></p></div></div>
    <div className="panel meter"><h3>Metered usage</h3><div className="burst-control">{f<718?'Simulate 2,000 events':count===2000?'Burst complete ✓':'Streaming events…'}</div>
      <div className="events">{count.toLocaleString('en-US')} <span>/ 2,000 events</span></div><div className="progress"><i style={{width:`${count/20}%`}}/></div>
      <div className="credit-row"><span>Credit grant</span><b>$150.00</b></div><div className="credit-row"><span>Projected usage credit</span><b>−${used.toFixed(2)}</b></div>
      <div className="credit-row balance"><span>Projected balance</span><b>${(150-used).toFixed(2)}</b></div>
      <div className="action invoice-link" style={{opacity:tween(f,795,805),transform:`scale(${f>=865&&f<871?.985:1})`}}>Open Clause-Cited Hosted Invoice ↗</div></div></>;
}
function Review({f}:{f:number}) {
  const provisioned=f>=694;
  return <div className="webpage" style={{...appear(f,519,8),opacity:tween(f,519,531)*tween(f,870,880,1,0)}}><SiteMast/>
    <div className="workspace-heading"><div><code>Contract review</code><h2>Acme Robotics Inc.</h2><p>{pdf} · 1 page · US</p></div><span className={'status '+(provisioned?'success':'pending')}>{provisioned?'Provisioned':'Awaiting approval'}</span></div>
    <div className="tabs"><span>Terms</span><span className={!provisioned?'selected':''}>Verification</span>{provisioned&&<span className="selected">Billing</span>}</div>
    <div className="work-grid">{provisioned?<Provisioned f={f}/>:<><Verification f={f}/><Approval f={f}/></>}</div></div>;
}
function Invoice({f}:{f:number}) {
  const paid=f>=990, scale=paid?tween(f,990,1002,.04,1):tween(f,982,990,1,.04);
  return <div className="hosted" style={appear(f,874,16)}><div className="invoice-sheet">
    <div className="invoice-mast"><span className="invoice-stripe">stripe</span><span>Hosted Invoice</span></div>
    <div className="invoice-body"><div className="invoice-overline"><code>INVOICE · ACME ROBOTICS INC.</code><div className={'status '+(paid?'success':'open')} style={{transform:`scaleY(${scale})`}}>{paid?'PAID ✓':'OPEN · NET 7'}</div></div>
    <h2 className="invoice-amount">$500.00</h2><p className="inv-desc">{paid?'Amount paid':'Amount due'} <span>·</span> USD</p>
    <div className="line-head"><code>Description</code><code>Amount</code></div><div className="line"><b>Onboarding &amp; Cluster Provisioning</b><b>$500.00</b></div>
    <div className="citation" style={appear(f,895,7)}><code>[Section 2.2 · p.1]</code><blockquote>“{invoiceQuote}”</blockquote></div>
    <div className="invoice-total"><b>Total</b><strong>$500.00</strong></div><div className="payment-note" style={{opacity:tween(f,990,1003)}}>✓ Payment confirmed by signed webhook</div></div>
  </div></div>;
}
const path=[
  [480,750,745],[488,758,746],[505,1350,540],[522,1360,555],[551,1050,614],[581,1015,709],
  [628,1030,715],[662,1380,742],[673,1380,742],[690,1400,650],[715,1332,506],[741,1329,511],
  [785,1480,618],[831,1466,702],[861,1374,834],[871,1374,834],[895,1300,760],[933,1205,732],[978,1220,732]
];
function Cursor({f}:{f:number}) {
  const next=path.findIndex(([frame])=>frame>f);
  const last=next<0?path.length-1:Math.max(0,next-1);
  const [a,x,y]=path[last], [b,nx,ny]=path[Math.min(last+1,path.length-1)];
  const mix=b>a?tween(f,a,b):0;
  const click=[505,665,718,865].find(t=>f>=t&&f<t+17);
  const ring=click===undefined?0:tween(f,click,click+16);
  return <div className="cursor" style={{left:x+(nx-x)*mix,top:y+(ny-y)*mix,opacity:tween(f,480,487)*tween(f,974,989,1,0)}}>
    {click!==undefined&&<i style={{transform:`translate(-50%,-50%) scale(${.35+ring})`,opacity:1-ring}}/>}
    <svg width="26" height="33" viewBox="0 0 26 33"><path d="m2 2 21 16-11 2-4.5 10Z" fill="white" stroke="#161618" strokeWidth="1.6" strokeLinejoin="round"/></svg>
    {f<505&&<div className="drag-file"><PdfIcon/>{pdf}</div>}</div>;
}
function Walkthrough() {
  const f=480+useCurrentFrame(), hosted=f>=874;
  return <AbsoluteFill style={{opacity:tween(f,480,490)*tween(f,1042,1049,1,0)}}><div className="browser">
    <div className="browser-bar"><div className="dots"><i/><i/><i/></div><div className="address"><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor"><rect x="3" y="7" width="10" height="8" rx="2"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg>{hosted?'invoice.stripe.com':domain}</div></div>
    {f<522&&<Intake f={f}/>}
    {f>=519&&f<880&&<Review f={f}/>}
    {hosted&&<Invoice f={f}/>}
    </div><Cursor f={f}/></AbsoluteFill>;
}
export function InvoqDemo() {
  return <AbsoluteFill className="film">
    <Sequence name="The problem" durationInFrames={120}><Statement/></Sequence>
    <Sequence name="Manual entry" from={120} durationInFrames={240}><Comparison/></Sequence>
    <Sequence name="Brand reveal" from={360} durationInFrames={120}><Lockup/></Sequence>
    <Sequence name="Product walkthrough" from={480} durationInFrames={570}><Walkthrough/></Sequence>
    <Sequence name="Outro" from={1050} durationInFrames={150}><Lockup outro/></Sequence>
    <Audio src={staticFile("voiceover.mp3")} volume={1}/>
  </AbsoluteFill>;
}

import {useState} from 'react'

const sampleTerms = [
  {section:'2.2', label:'Onboarding', amount:'$500.00', period:'Upon execution',
    quote:'Client shall pay a one-time onboarding and cluster provisioning fee of $500.00 USD upon execution.'},
  {section:'2.3', label:'Ramp subscription', amount:'$300.00', period:'Monthly · months 1–3',
    quote:'During the initial three-month ramp period, Client shall pay $300.00 USD per month.'},
  {section:'2.4', label:'Standard subscription', amount:'$900.00', period:'Monthly · from month 4',
    quote:'Commencing in Month 4 and continuing thereafter, the recurring base platform fee shall adjust to $900.00 USD per month.'},
]

export function SampleAgreement() {
  const [selected, setSelected] = useState(0)
  const term = sampleTerms[selected]
  return <section className="agreement" id="sample" aria-labelledby="sample-title">
    <div className="agreement-heading">
      <div><small>Sample agreement</small><h2 id="sample-title">Acme Robotics Inc.</h2></div>
      <a href="/api/sample-pdf/sample-a" download>Download PDF ↓</a>
    </div>
    <div className="agreement-body">
      <div className="term-list" aria-label="Sample contract terms">
        {sampleTerms.map((item,i)=><button type="button" key={item.section} aria-pressed={selected===i}
          aria-controls="sample-evidence" onClick={()=>setSelected(i)}>
          <span className="section-ref">§ {item.section}</span><span>{item.label}</span><strong>{item.amount}</strong>
        </button>)}
      </div>
      <div className="sample-evidence" id="sample-evidence" aria-live="polite">
        <small>Section {term.section} · Page 1</small>
        <blockquote>“{term.quote}”</blockquote>
        <p>{term.period}</p>
      </div>
    </div>
  </section>
}

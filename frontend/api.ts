export type Evidence = {page:number;clause_id:string;verbatim_quote:string}
type Fee = Evidence & {label:string;amount_usd:string}
export type StripeState = {hosted_invoice_url:string;portal_url:string;invoice_status:string;setup_invoice_id:string}
export type Deal = {
 deal_id:string;status:string;source_name:string;page_count:number;stripe?:StripeState
 audit:{status:string;field:string;message:string}[]
 spec:{client:{name:string;country_iso2:string;payment_terms_days:number;payment_terms_evidence:Evidence};
 one_time_fees:Fee[];credit_commitments:Fee[];subscription_phases:(Evidence & {label:string;monthly_amount_usd:string;duration_months:number|null})[];
 metered_usage:Evidence & {unit_label:string;tiers:{unit_amount_usd:string;up_to:number|null}[]}}
}
export async function api<T>(path:string,body?:FormData|object):Promise<T>{
 const form=body instanceof FormData
 const response=await fetch(path,{method:body?'POST':'GET',headers:body?{'X-Invoq-Request':'1',...(!form?{'Content-Type':'application/json'}:{})}:undefined,body:form?body:body?JSON.stringify(body):undefined})
 const data=await response.json()
 if(!response.ok){
  if(response.status===401&&!path.startsWith('/api/auth/')) window.dispatchEvent(new Event('invoq-session-expired'))
  const e=data.error??data.detail
  throw new Error([e?.message??'Request failed',...(e?.issues??[]).map((i:{field:string;reason:string})=>i.field+' — '+i.reason)].join(' · '))
 }
 return data
}
export const usd=(value:string|number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:8}).format(Number(value))

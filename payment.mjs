// Payment gateway webhook: the only way an order becomes paid automatically.
// Nothing the customer's browser sends (thank-you page, order form, polling) can mark an order paid.
//
// The gateway (or a small relay in front of it) POSTs to https://fushar-sa.com/api/payhook
//   X-Fushar-Pay-Timestamp: <unix seconds>
//   X-Fushar-Pay-Signature: sha256=<hex HMAC-SHA256(PAYMENT_WEBHOOK_SECRET, timestamp + "." + raw body)>
//   {"reference":"fushar-12","amount":8900,"currency":"SAR","status":"paid","payment_id":"pay_abc"}
// amount is in halalas. A gateway that signs differently is mapped here; the checks in engine.mjs stay the same.
import {createHmac,timingSafeEqual} from 'node:crypto'

export const paymentReady=()=>(process.env.PAYMENT_WEBHOOK_SECRET||'').length>=32

export function verifyPayment(headers,raw,now=Date.now()){
 if(!paymentReady())return null
 const stamp=String(headers['x-fushar-pay-timestamp']||'')
 const signature=String(headers['x-fushar-pay-signature']||'').replace(/^sha256=/,'')
 if(!/^\d{10}$/.test(stamp)||Math.abs(now/1000-Number(stamp))>300)return null
 if(!/^[a-f0-9]{64}$/.test(signature))return null
 const expected=createHmac('sha256',process.env.PAYMENT_WEBHOOK_SECRET).update(stamp+'.'+raw).digest('hex')
 if(!timingSafeEqual(Buffer.from(signature),Buffer.from(expected)))return null
 let body
 try{body=JSON.parse(raw)}catch{return null}
 const id=/^fushar-(\d{1,9})$/.exec(String(body?.reference||''))?.[1]
 if(!id||!Number.isInteger(body.amount)||typeof body.currency!=='string'||typeof body.status!=='string'||!/^[\w-]{4,80}$/.test(String(body.payment_id||'')))return null
 return {order:Number(id),amount:body.amount,currency:body.currency.toUpperCase(),status:body.status,paymentId:String(body.payment_id)}
}

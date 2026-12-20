// Pure predicates shared by the server and its bounded verification models.
export const reservationExpired = (deadline, now) => deadline <= now

export const claimMatchesOrder = (claimOrder, requestedOrder) => claimOrder === requestedOrder

export const sessionIsLive = (expires, seen, now) =>
 expires > now && seen > now - 3600000

export const paymentMatchesOrder = (boundOrder, requestedOrder) =>
 boundOrder === null || boundOrder === requestedOrder

export function mayWritePanel(role, path, kind){
 if(role==='owner'||path==='/api/password')return true
 if(role==='catalog')return ['/api/product','/api/image','/api/rank','/api/dupproduct'].includes(path)
 if(role==='sales'){
  return ['/api/status','/api/reveal','/api/relink'].includes(path)||
   (path==='/api/record'&&['ticket','note','expiry','otag'].includes(kind))
 }
 return false
}

import {paymentMatchesOrder,reservationExpired} from '../workflow-rules.mjs'

type Order = 1 | 2
type Status = 'new' | 'reserved' | 'expired' | 'delivered'
let first: Status = 'new'
let second: Status = 'new'
let stockOwner: 0 | Order = 0
let firstClock: 0 | 1 = 0
let secondClock: 0 | 1 = 0
let firstReceipt = false
let secondReceipt = false
let deliveredAfterDeadline = false
let latePaymentRecorded = false

const status = (id: Order) => id === 1 ? first : second
const setStatus = (id: Order, next: Status) => {
 if(id === 1) first = next
 else second = next
}

export const reserve = (id: Order) => {
 if(stockOwner !== 0 || status(id) !== 'new') return
 stockOwner = id
 setStatus(id,'reserved')
}

const clock = (id: Order) => id === 1 ? firstClock : secondClock
export const reachDeadline = (id: Order) => {
 if(status(id) !== 'reserved') return
 if(id === 1) firstClock = 1
 else secondClock = 1
}

const expireIfDue = (id: Order) => {
 if(status(id) !== 'reserved' || !reservationExpired(1,clock(id))) return
 setStatus(id,'expired')
 stockOwner = 0
}
export const sweep = (id: Order) => { expireIfDue(id) }

// A gateway retry uses payment 1 again. The model explores either order receiving it.
export const acceptPayment = (id: Order) => {
 if(status(id) === 'new') return
 if(id === 1 ? firstReceipt : secondReceipt) return
 const bound = firstReceipt ? 1 : secondReceipt ? 2 : null
 if(!paymentMatchesOrder(bound,id)) return
 expireIfDue(id)
 if(id === 1) firstReceipt = true
 else secondReceipt = true
 if(status(id) === 'expired'){
  latePaymentRecorded = true
  return
 }
 if(clock(id) === 1) deliveredAfterDeadline = true
 setStatus(id,'delivered')
}

export const receiptsAreUnique = () => !(firstReceipt && secondReceipt)
export const deadlineEnforced = () => !deliveredAfterDeadline
export const stockHasAtMostOneOwner = () =>
 !( (first === 'reserved' || first === 'delivered') && (second === 'reserved' || second === 'delivered') )
export const stockMatchesOrder = () =>
 (stockOwner === 1 ? (first === 'reserved' || first === 'delivered') :
  stockOwner === 2 ? (second === 'reserved' || second === 'delivered') :
  (first !== 'reserved' && first !== 'delivered' && second !== 'reserved' && second !== 'delivered'))
export const latePaymentDoesNotDeliver = () => !latePaymentRecorded || first === 'expired' || second === 'expired'

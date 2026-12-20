// One order, two attempts. The provider must persist and replay one result per key.
let phase = 'paid'
let attempts = 0
let charges = 0
let providerRecordedKey = false
let resultReceived = false

export const acquireLease = () => {
 if((phase !== 'paid' && phase !== 'retry') || attempts === 2) return
 phase = 'leased'
 attempts += 1
}
export const sendStableKey = () => {
 if(phase !== 'leased') return
 if(!providerRecordedKey){
  charges += 1
  providerRecordedKey = true
 }
 phase = 'providerRecorded'
}
export const loseReplyOrProcess = () => {
 if(phase !== 'leased' && phase !== 'providerRecorded' && phase !== 'reply') return
 resultReceived = false
 phase = 'retry'
}
export const receiveReply = () => {
 if(phase !== 'providerRecorded') return
 resultReceived = true
 phase = 'reply'
}
export const commitDelivery = () => {
 if(phase !== 'reply') return
 phase = 'delivered'
}

export const oneCharge = () => charges <= 1
export const committedDeliveryHasReply = () => phase !== 'delivered' || (resultReceived && charges === 1)

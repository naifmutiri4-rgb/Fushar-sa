import {claimMatchesOrder,mayWritePanel,sessionIsLive} from '../workflow-rules.mjs'
type Order = 1 | 2
let sessionPresent = true
let now = 0
let firstTokenActive = true
let honoredAfterRevocation = false
let wrongOrderHonored = false
let lastAdminDecision = "none"
let lastClaimDecision = "none"
let lastPanelDecision = "none"
let restrictedActionHonored = false

export const revoke = () => { sessionPresent = false }
export const advanceToExpiry = () => { now = 3600000 }
export const revokeClaim = () => { firstTokenActive = false }
export const adminRequest = () => {
 const allowed = sessionPresent && sessionIsLive(3600000,0,now)
 lastAdminDecision = allowed ? "allowed" : "denied"
 if(allowed && (!sessionPresent || now >= 3600000)) honoredAfterRevocation = true
}
export const claimRequest = (tokenOrder: Order, requestedOrder: Order) => {
 const tokenActive = tokenOrder === 1 ? firstTokenActive : true
 const allowed = tokenActive && claimMatchesOrder(tokenOrder,requestedOrder)
 lastClaimDecision = allowed ? "allowed" : "denied"
 if(allowed && (tokenOrder !== requestedOrder || !tokenActive)) wrongOrderHonored = true
}
export const revokedOrExpiredSessionIsDenied = () => !honoredAfterRevocation
export const claimOnlyHonorsActiveBoundOrder = () => !wrongOrderHonored

export const panelRequest = (role: 'owner' | 'sales' | 'catalog' | 'view', path: '/api/providerretry' | '/api/staff' | '/api/product' | '/api/password' | '/api/record', kind: 'ticket' | 'automation') => {
 const allowed = mayWritePanel(role,path,kind)
 lastPanelDecision = allowed ? "allowed" : "denied"
 const ownerOperation = path === '/api/providerretry' || path === '/api/staff' || (path === '/api/record' && kind === 'automation')
 if(allowed && ((role !== 'owner' && ownerOperation) || (role === 'view' && path !== '/api/password'))) restrictedActionHonored = true
}
export const restrictedPanelActionsAreDenied = () => !restrictedActionHonored

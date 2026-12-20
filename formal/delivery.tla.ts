type Worker = 1 | 2
let persisted: 0 | Worker = 0
let firstPrepared = false
let secondPrepared = false
let firstCalled = false
let secondCalled = false
let completed = false

export const readPaidOrder = (worker: Worker) => {
 if(persisted !== 0 || completed) return
 if(worker === 1) firstPrepared = true
 else secondPrepared = true
}

// Committing the lease is conditional on the persisted revision.
export const saveLease = (worker: Worker) => {
 if(persisted !== 0 || completed || !(worker === 1 ? firstPrepared : secondPrepared)) return
 persisted = worker
}
export const callProvider = (worker: Worker) => {
 if(completed || !(worker === 1 ? firstPrepared : secondPrepared)) return
 if(persisted !== worker) return
 if(worker === 1) firstCalled = true
 else secondCalled = true
}
export const saveDelivery = (worker: Worker) => {
 if(!(worker === 1 ? firstCalled : secondCalled)) return
 completed = true
}

export const oneWorkerCalls = () => !(firstCalled && secondCalled)

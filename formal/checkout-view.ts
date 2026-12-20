export const title = 'فشار | الحجز والدفع'
export const state = (s: Record<string, string|boolean|number>) => {
 if(s.firstReceipt && s.secondReceipt) return 'الدفعة مسجّلة لطلبين'
 if(s.deliveredAfterDeadline) return 'سُلّم الطلب بعد انتهاء الحجز'
 if(s.first === 'delivered' || s.second === 'delivered') return 'تم التسليم'
 if(s.latePaymentRecorded) return 'دفع متأخر للمراجعة'
 if(s.stockOwner === 1 && s.firstClock === 1 || s.stockOwner === 2 && s.secondClock === 1) return 'انتهت مهلة الحجز'
 if(s.stockOwner) return 'الوحدة محجوزة'
 if(s.first === 'expired' || s.second === 'expired') return 'أُعيدت الوحدة للمخزون'
 return 'الوحدة متاحة'
}
export const step = (action: string) => {
 if(action.startsWith('reserve')) return 'حجز وحدة'
 if(action.startsWith('reachDeadline')) return 'انتهاء المهلة'
 if(action.startsWith('sweep')) return 'تحرير الوحدة'
 if(action.startsWith('acceptPayment')) return 'استلام إشعار الدفع'
 return action
}

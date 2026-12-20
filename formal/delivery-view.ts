export const title = 'فشار | تسليم الطلب عبر المزوّد'
export const state = (s: Record<string, string|boolean|number>) => {
 if(s.firstCalled && s.secondCalled) return 'أُرسل الطلب مرّتين'
 if(s.completed) return 'حُفظ التسليم'
 if(s.firstCalled || s.secondCalled) return 'أُرسل الطلب للمزوّد'
 if(s.persisted) return 'حُفظ الحجز لعامل واحد'
 if(s.firstPrepared && s.secondPrepared) return 'عاملان قرآ الطلب'
 if(s.firstPrepared || s.secondPrepared) return 'عامل قرأ الطلب'
 return 'طلب مدفوع'
}
export const step = (action: string) => {
 if(action.startsWith('readPaidOrder')) return 'قراءة الطلب'
 if(action.startsWith('saveLease')) return 'حفظ الحجز بشرط الإصدار'
 if(action.startsWith('callProvider')) return 'إرسال الطلب للمزوّد'
 if(action.startsWith('saveDelivery')) return 'حفظ نتيجة التسليم'
 return action
}

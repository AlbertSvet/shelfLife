const DAY = 86_400_000

// '2026-12-20' → дней до даты (отрицательное = просрочено)
export function getDaysLeft(expiryDate: string): number {
  const expiry = new Date(expiryDate + 'T00:00:00') // локальная полночь
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((expiry.getTime() - today.getTime()) / DAY)
}

// '2026-12-20' → '20.12.2026'
export function formatDate(expiryDate: string): string {
  const [year, month, day] = expiryDate.split('-')
  return `${day}.${month}.${year}`
}

// Подпись для строки продукта
export function daysLabel(days: number): string {
  if (days < 0) return `Expired ${-days} d ago`
  if (days === 0) return 'Expires today'
  return days === 1 ? '1 day left' : `${days} days left`
}

export type Status = 'expired' | 'soon' | 'ok'

export function getStatus(days: number): Status {
  if (days < 0) return 'expired'
  if (days <= 5) return 'soon'
  return 'ok'
}

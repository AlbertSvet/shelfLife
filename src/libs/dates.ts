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


// Срок, по которому считаем статус: меньшая из двух дат
// (оригинальный срок и «использовать до» после вскрытия)
export function effectiveExpiry(p: { expiryDate: string; useBy: string | null }): string {
  return p.useBy && p.useBy < p.expiryDate ? p.useBy : p.expiryDate
}

const pad2 = (n: number) => String(n).padStart(2, '0')

function toStr(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

// Сегодня как 'YYYY-MM-DD' (локальная дата устройства)
export function todayStr(): string {
  return toStr(new Date())
}

// '2026-12-21' + 3 → '2026-12-24'
export function addDays(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  return toStr(new Date(y, m - 1, d + n))
}

// Срок годности готового продукта.
// 'months': календарный месяц минус день (22.12 + 1 мес → 21.01).
// 'days': N дней, день производства считается первым (22.12 + 30 дн → 20.01).
export function calcExpiry(produced: string, value: number, unit: 'days' | 'months'): string {
  if (unit === 'days') return addDays(produced, value - 1)
  const [y, m, d] = produced.split('-').map(Number)
  const lastDay = new Date(y, m - 1 + value + 1, 0).getDate() // дней в целевом месяце
  const target = new Date(y, m - 1 + value, Math.min(d, lastDay))
  return addDays(toStr(target), -1)
}

// Сотрудники входят коротким логином (ird, mmh...). Для Supabase это служебная почта.
export const LOGIN_DOMAIN = 'shelflife.example.com'

export function toEmail(login: string): string {
  const value = login.trim()
  return value.includes('@') ? value : `${value.toLowerCase()}@${LOGIN_DOMAIN}`
}

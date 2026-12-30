export const DEPARTMENTS = [
  { id: 'IRD', label: 'IRD' },
  { id: 'MJ', label: 'MJ' },
  { id: 'MMH', label: 'MMH' },
  { id: 'COMMISSARY', label: 'Commissary' },
  { id: 'SOULT', label: 'Soult' },
  { id: 'CAFETERIA', label: 'Cafeteria' },
] as const

export const ALL = 'ALL'

export function isDepartment(value: string | null): value is string {
  return DEPARTMENTS.some((d) => d.id === value)
}

// Какие отделы доступны аккаунту. 'ALL' в профиле означает «все отделы».
export function allowedDepartments(departments: string[] | undefined | null): string[] {
  const all = DEPARTMENTS.map((d) => d.id as string)
  if (!departments) return []
  if (departments.includes(ALL)) return all
  return all.filter((id) => departments.includes(id))
}

export const DEPARTMENTS = [
  { id: 'IRD', label: 'IRD' },
  { id: 'MJ', label: 'MJ' },
  { id: 'MMH', label: 'MMH' },
  { id: 'COMMISSARY', label: 'Commissary' },
  { id: 'SOULT', label: 'Soult' },
] as const

export const ALL = 'ALL'

export function isDepartment(value: string | null): value is string {
  return DEPARTMENTS.some((d) => d.id === value)
}

// Места хранения. id совпадает со значением поля storage в базе.
export const PLACES = [
  { id: 'fridge', label: 'Fridge' },
  { id: 'freezer', label: 'Freezer' },
  { id: 'dry', label: 'Dry store' },
  { id: 'cooking', label: 'Cooking items' },
] as const

export function isPlace(value: string | null): value is string {
  return PLACES.some((p) => p.id === value)
}

// 'dry' → 'Dry store' (для неизвестных значений показываем как есть)
export function placeLabel(id: string): string {
  return PLACES.find((p) => p.id === id)?.label ?? id
}

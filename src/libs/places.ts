// Места хранения (значения поля storage в базе)
export const STORAGES = [
  { id: 'fridge', label: 'Fridge' },
  { id: 'freezer', label: 'Freezer' },
  { id: 'dry', label: 'Dry store' },
] as const

// Вкладки внутри отдела: места хранения + Cooking items (это тип продукта, а не место)
export const PLACES = [
  ...STORAGES,
  { id: 'cooking', label: 'Cooking items' },
] as const

// Где может лежать готовая заготовка
export const COOKING_STORAGES = STORAGES.filter((s) => s.id !== 'dry')

export function isPlace(value: string | null): value is string {
  return PLACES.some((p) => p.id === value)
}

// Готовая заготовка. storage === 'cooking' оставлен для тестовых записей старого формата.
export function isCookingItem(p: { kind: string; storage: string }): boolean {
  return p.kind === 'cooking' || p.storage === 'cooking'
}

// 'dry' → 'Dry store' (для неизвестных значений показываем как есть)
export function placeLabel(id: string): string {
  return PLACES.find((p) => p.id === id)?.label ?? id
}

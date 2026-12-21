// Превращает ошибку Supabase или сети в понятное сообщение для пользователя
export function friendlyError(e: unknown): string {
  const msg =
    e instanceof Error
      ? e.message
      : typeof e === 'object' && e !== null && 'message' in e
        ? String((e as { message: unknown }).message)
        : ''

  if (!msg || /failed to fetch|network|load failed/i.test(msg)) {
    return 'Could not save. Check your connection and try again.'
  }
  return msg
}

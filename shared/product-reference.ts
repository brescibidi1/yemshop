const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function publicProductReference(value: string | null | undefined) {
  const reference = value?.trim() ?? ''
  return uuid.test(reference) ? '' : reference
}

export function validProductReference(value: string) {
  return publicProductReference(value).length > 0 && value.length <= 100 && !/\p{Cc}/u.test(value)
}

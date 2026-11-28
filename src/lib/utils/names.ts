/** "Ana Paula Lima" → "AL". */
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : ''
  return (first + last).toUpperCase() || '?'
}

/** "Ana Paula Lima" → "Ana". */
export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name
}

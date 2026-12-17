export function maxCharacters(value: string, limit: number) {
  if (Array.from(value).length > limit) return `Use at most ${limit} characters.`;
}

export function maxBytes(value: string | null, limit: number) {
  if (value && new Blob([value]).size > limit) return `Use at most ${limit} UTF-8 bytes.`;
}

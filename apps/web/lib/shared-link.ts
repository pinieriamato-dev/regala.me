// What another app sent through "Compartir" (share_target in app/manifest.ts). Android puts the link in the text.
export function sharedLink(params: Record<string, string | string[] | undefined>): string | null {
  for (const key of ['link', 'texto', 'titulo']) {
    const match = String(params[key] ?? '').match(/https?:\/\/[^\s<>"]+/i)
    if (match) return match[0].slice(0, 2000)
  }
  return null
}

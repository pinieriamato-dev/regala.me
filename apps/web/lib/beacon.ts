// Browser side of /api/t. It never waits and never fails.
export function beacon(data: Record<string, unknown>): void {
  fetch('/api/t', { method: 'POST', body: JSON.stringify(data), keepalive: true }).catch(() => {})
}

// Errors with a digest come from the server, which already reported them.
export function reportCrash(error: Error & { digest?: string }): void {
  if (!error.digest) beacon({ type: 'error', name: error.name.slice(0, 60), message: error.message.slice(0, 500) })
}

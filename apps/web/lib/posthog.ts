export type EventProps = Record<string, string | number | boolean | null>

type Event = {
  event: string
  distinctId: string
  props?: Record<string, unknown>
  // Same uuid and timestamp twice = PostHog keeps one.
  uuid?: string
  timestamp?: string
}

// PostHog over its HTTP API: no SDK, nothing shipped to the browser. No-op unless POSTHOG_KEY is set,
// so local dev and previews without the key stay silent. Never throws: analytics can't break an action.
// Only fetch in here: instrumentation.ts also runs on the edge runtime.
export async function capture({ event, distinctId, props, uuid, timestamp }: Event): Promise<void> {
  const key = process.env.POSTHOG_KEY
  if (!key) return
  const host = process.env.POSTHOG_HOST || 'https://us.i.posthog.com'
  try {
    await fetch(`${host}/capture/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: key,
        event,
        distinct_id: distinctId,
        ...(uuid && { uuid }),
        // The request comes from our server: its location is not the visitor's.
        properties: { ...props, $lib: 'regala-server', $geoip_disable: true },
        timestamp: timestamp ?? new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(3000),
    })
  } catch {
    // Lost event.
  }
}

// Error texts can quote what someone typed. Mails, links and quoted values stay out.
export function scrub(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, '<url>')
    .replace(/[^\s@"'(=]+@[^\s@"')]+/g, '<mail>')
    .replace(/=\([^)]*\)/g, '=(…)')
    .slice(0, 500)
}

export function captureError(error: { name?: string; message?: string }, props: EventProps): Promise<void> {
  return capture({
    event: '$exception',
    distinctId: 'app',
    props: {
      ...props,
      $process_person_profile: false,
      $exception_list: [{ type: error.name || 'Error', value: scrub(error.message ?? ''), mechanism: { handled: false, synthetic: false } }],
    },
  })
}

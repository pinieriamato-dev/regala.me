import type { Instrumentation } from 'next'
import { captureError } from '@/lib/posthog'

// Every error a request throws on the server. `routePath` is the pattern (/[username]/[slug]), never whose page it was.
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const { name, message, digest } = error as Error & { digest?: string }
  await captureError({ name, message }, { where: 'server', digest: digest ?? null, method: request.method, route: context.routePath, kind: context.routeType })
}

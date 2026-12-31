'use client'

import { useCallback, useReducer } from 'react'

const RETRY_AT_MS = [60, 250, 800, 2000]

// Call it after a Server Action that revalidates the page. The new page comes back with the action, but React
// sometimes leaves that render suspended and never retries it: the change is saved and the screen stays old
// until the next tap (measured on Next 15.5.18 and 15.5.31, 15-30% of the time). Any state update makes React
// try again, so this schedules a few empty ones. Remove it once a Next upgrade passes without it.
export function useSettle() {
  const [, tick] = useReducer((n: number) => n + 1, 0)
  return useCallback(() => {
    for (const ms of RETRY_AT_MS) setTimeout(tick, ms)
  }, [])
}
